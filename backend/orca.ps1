param([switch]$LibraryOnly)

# AutoSlicer-owned Windows interop. Reads profile JSON only; never writes Orca data.
Set-StrictMode -Version 3
$ErrorActionPreference = 'Stop'

function Get-Field($Object, [string]$Name) {
    if ($null -eq $Object) { return $null }
    if ($Object -is [System.Collections.IDictionary]) { return $Object[$Name] }
    $property = $Object.PSObject.Properties[$Name]
    if ($null -ne $property) { return $property.Value }
    return $null
}

function Get-OrcaPaths($Request) {
    $appPath = [string](Get-Field $Request 'appPath')
    $requestedConfig = [string](Get-Field $Request 'configPath')
    foreach ($localPath in @($appPath, $requestedConfig)) {
        if ($localPath -and ($localPath -notmatch '^[A-Za-z]:[\\/]' -or $localPath -match '^\\\\')) { throw 'Use an absolute path on a local Windows drive.' }
    }
    if (-not $appPath) {
        $candidates = @(
            "$env:ProgramFiles\OrcaSlicer\orca-slicer.exe",
            "${env:ProgramFiles(x86)}\OrcaSlicer\orca-slicer.exe",
            "$env:LOCALAPPDATA\Programs\OrcaSlicer\orca-slicer.exe"
        )
        $appPath = $candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    }
    if (-not $appPath -or -not (Test-Path -LiteralPath $appPath -PathType Leaf) -or [IO.Path]::GetExtension($appPath) -ne '.exe') {
        throw 'Locate your installed OrcaSlicer executable (.exe).'
    }
    $appPath = (Resolve-Path -LiteralPath $appPath).Path
    $resourcePath = Join-Path (Split-Path -Parent $appPath) 'resources\profiles'
    if (-not (Test-Path -LiteralPath $resourcePath -PathType Container)) {
        throw 'The selected installation has no resources\profiles folder. Select the OrcaSlicer executable in its installation folder.'
    }
    $configPath = $requestedConfig
    if (-not $configPath) { $configPath = "$env:APPDATA\OrcaSlicer" }
    if (-not (Test-Path -LiteralPath $configPath -PathType Container)) {
        throw 'Locate your OrcaSlicer configuration folder (normally %APPDATA%\OrcaSlicer).'
    }
    $configPath = (Resolve-Path -LiteralPath $configPath).Path
    return @{ appPath = $appPath; configPath = $configPath; resourcePath = $resourcePath }
}

function Read-OrcaCatalog($Paths) {
    $entries = [Collections.Generic.List[object]]::new()
    $warnings = [Collections.Generic.List[string]]::new()
    # Cached system profiles supersede installed defaults; accounts stay separate.
    $roots = @(
        @{ path = $Paths.resourcePath; source = 'installed' },
        @{ path = (Join-Path $Paths.configPath 'system'); source = 'system' },
        @{ path = (Join-Path $Paths.configPath 'user'); source = 'user' }
    )
    $systemEntries = @{}
    $visitedCount = 0
    foreach ($root in $roots) {
        if (-not (Test-Path -LiteralPath $root.path -PathType Container)) { continue }
        $rootItem = Get-Item -LiteralPath $root.path
        if ($rootItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Profile roots must not be directory links.' }
        $directories = [Collections.Generic.Queue[string]]::new()
        $directories.Enqueue($root.path)
        while ($directories.Count -gt 0) {
            $directory = $directories.Dequeue()
            foreach ($file in Get-ChildItem -LiteralPath $directory -Force) {
                $visitedCount += 1
                if ($visitedCount -gt 60000) { throw 'Profile folder is too large. Select the OrcaSlicer configuration folder only.' }
                if ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
                if ($file.PSIsContainer) { $directories.Enqueue($file.FullName); continue }
                if ($file.Extension -ne '.json') { continue }
                $relative = $file.FullName.Substring($root.path.Length).TrimStart('\', '/')
                $segments = $relative -split '[\\/]'
                $scope = @($segments | Where-Object { $_ -in @('machine', 'filament', 'process') } | Select-Object -Last 1)
                if ($scope.Count -eq 0) { continue }
                try {
                    if ($file.Length -gt 4MB) { throw 'profile exceeds the 4 MB read limit' }
                    $raw = [IO.File]::ReadAllText($file.FullName) | ConvertFrom-Json
                    if ($raw -is [array] -or $null -eq $raw -or $raw -isnot [pscustomobject]) { throw 'expected a JSON object' }
                    $name = [string](Get-Field $raw 'name')
                    if (-not $name) { $name = $file.BaseName }
                    $kind = [string](Get-Field $raw 'type')
                    if ($kind -and $kind -ne $scope[0]) { continue }
                    $entry = @{
                        id = $file.FullName; name = $name; scope = $scope[0]; source = $root.source
                        vendor = $(if ($root.source -eq 'user') { '' } else { $segments[0] })
                        account = $(if ($root.source -eq 'user') { $segments[0] } else { '' })
                        raw = $raw
                    }
                    if ($root.source -eq 'user') { $entries.Add($entry) }
                    else { $systemEntries["$($entry.vendor)|$($entry.scope)|$name"] = $entry }
                } catch {
                    # Do not include profile contents or parser exceptions in diagnostics.
                    $warnings.Add("Skipped invalid profile: $relative")
                }
            }
        }
    }
    foreach ($entry in $systemEntries.Values) { $entries.Add($entry) }
    $byName = @{}
    $byId = @{}
    foreach ($entry in $entries) {
        $key = "$($entry.scope)|$($entry.name)"
        if (-not $byName.ContainsKey($key)) { $byName[$key] = [Collections.Generic.List[object]]::new() }
        $byName[$key].Add($entry)
        $byId[$entry.id] = $entry
    }
    return @{ entries = $entries; byName = $byName; byId = $byId; cache = @{}; warnings = $warnings }
}

function Resolve-OrcaProfile($Entry, $Catalog, [string[]]$Stack = @()) {
    if ($Catalog.cache.ContainsKey($Entry.id)) { return $Catalog.cache[$Entry.id] }
    if ($Stack -contains $Entry.id -or $Stack.Count -ge 64) { throw "Inheritance cycle or excessive depth in '$($Entry.name)'." }
    $settings = @{}
    $chain = @()
    $parentProperty = $Entry.raw.PSObject.Properties['inherits']
    $parentName = $null
    if ($null -ne $parentProperty) { $parentName = $parentProperty.Value }
    if ($null -ne $parentName -and $parentName -isnot [string]) { throw "Unsupported inheritance format in '$($Entry.name)'." }
    if ($parentName) {
        $matches = @($Catalog.byName["$($Entry.scope)|$parentName"] | Where-Object { $_ -and $_.id -ne $Entry.id })
        if ($Entry.source -eq 'user') {
            $local = @($matches | Where-Object { $_.source -eq 'user' -and $_.account -eq $Entry.account })
            $matches = $(if ($local.Count -gt 0) { $local } else { @($matches | Where-Object { $_.source -ne 'user' }) })
        } else {
            $matches = @($matches | Where-Object { $_.vendor -eq $Entry.vendor -and $_.source -ne 'user' })
        }
        $matches = @($matches)
        if ($matches.Count -ne 1) { throw "Missing or ambiguous parent '$parentName' for '$($Entry.name)'." }
        $parent = Resolve-OrcaProfile $matches[0] $Catalog ($Stack + @($Entry.id))
        foreach ($key in $parent.settings.Keys) { $settings[$key] = $parent.settings[$key] }
        $chain = @($parent.chain) + @($matches[0].name)
    }
    foreach ($property in $Entry.raw.PSObject.Properties) { $settings[$property.Name] = $property.Value }
    $resolved = @{ settings = $settings; chain = $chain }
    $Catalog.cache[$Entry.id] = $resolved
    return $resolved
}

function Get-BuildVolume($Settings) {
    $area = Get-Field $Settings 'printable_area'
    $points = @()
    foreach ($point in @($area)) {
        if ($point -isnot [string] -or $point -notmatch '^(-?\d+(?:\.\d+)?)x(-?\d+(?:\.\d+)?)$') { return $null }
        $points += ,@([double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture), [double]::Parse($Matches[2], [Globalization.CultureInfo]::InvariantCulture))
    }
    if ($points.Count -lt 3) { return $null }
    $xs = @($points | ForEach-Object { $_[0] }); $ys = @($points | ForEach-Object { $_[1] })
    $minX = ($xs | Measure-Object -Minimum).Minimum; $minY = ($ys | Measure-Object -Minimum).Minimum
    $width = ($xs | Measure-Object -Maximum).Maximum - $minX
    $depth = ($ys | Measure-Object -Maximum).Maximum - $minY
    $height = 0.0
    $heightText = [string](Get-Field $Settings 'printable_height')
    if (-not [double]::TryParse($heightText, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$height) -or $height -le 0 -or $height -gt 10000) { return $null }
    if ($width -le 0 -or $depth -le 0 -or $width -gt 10000 -or $depth -gt 10000) { return $null }
    return @{ width = $width; depth = $depth; height = $height; minX = $minX; minY = $minY; polygon = $points }
}

function Invoke-OrcaRequest($Request) {
    $action = [string](Get-Field $Request 'action')
    if ($action -notin @('scan', 'resolve')) { throw 'Unknown Orca read operation.' }
    $paths = Get-OrcaPaths $Request
    $catalog = Read-OrcaCatalog $paths
    if ($action -eq 'resolve') {
        $idProperty = $Request.PSObject.Properties['ids']
        $requestedIds = $null
        if ($null -ne $idProperty) { $requestedIds = $idProperty.Value }
        if ($requestedIds -isnot [array] -or $requestedIds.Count -gt 3) { throw 'Select up to three profiles to resolve.' }
        $profiles = [Collections.Generic.List[object]]::new()
        foreach ($id in $requestedIds) {
            if (-not $catalog.byId.ContainsKey([string]$id)) { throw 'The selected profile no longer exists. Rescan Orca profiles.' }
            $entry = $catalog.byId[[string]$id]
            $resolved = Resolve-OrcaProfile $entry $catalog
            $profiles.Add(@{ id = $entry.id; settings = $resolved.settings; chain = @($resolved.chain) })
        }
        return @{ profiles = @($profiles.ToArray()) }
    }
    $profiles = [Collections.Generic.List[object]]::new()
    foreach ($entry in $catalog.entries) {
        $instantiation = Get-Field $entry.raw 'instantiation'
        if ($entry.source -ne 'user' -and "$instantiation" -ne 'true') { continue }
        if ($entry.source -eq 'user' -and "$instantiation" -eq 'false') { continue }
        $issue = $null; $settings = @{}; $chain = @()
        try {
            $resolved = Resolve-OrcaProfile $entry $catalog
            $settings = $resolved.settings; $chain = @($resolved.chain)
        } catch { $issue = $_.Exception.Message }
        $volume = $(if ($entry.scope -eq 'machine' -and -not $issue) { Get-BuildVolume $settings } else { $null })
        if ($entry.scope -eq 'machine' -and -not $issue -and $null -eq $volume) { $issue = 'No valid printable area and height in the resolved printer profile.' }
        $bedKeys = @('cool_plate_temp', 'eng_plate_temp', 'hot_plate_temp', 'textured_plate_temp', 'supertack_plate_temp')
        $beds = @($bedKeys | Where-Object { $settings.ContainsKey($_) })
        $profiles.Add(@{
            id = $entry.id; name = $entry.name; scope = $entry.scope; source = $entry.source; vendor = $entry.vendor; account = $entry.account
            compatiblePrinters = @(Get-Field $settings 'compatible_printers' | Where-Object { $_ })
            compatibilityCondition = [string](Get-Field $settings 'compatible_printers_condition')
            nozzleDiameters = @(Get-Field $settings 'nozzle_diameter' | Where-Object { $_ })
            material = @(Get-Field $settings 'filament_type' | Where-Object { $_ })
            bedKeys = $beds; buildVolume = $volume; chain = $chain; issue = $issue
        })
    }
    if ($profiles.Count -eq 0) { throw 'No usable profile files found. Check the installation and configuration folders.' }
    $version = [string](Get-Item -LiteralPath $paths.appPath).VersionInfo.ProductVersion
    $appVersion = $(if ($version -match '(\d+\.\d+\.\d+)') { $Matches[1] } else { '' })
    return @{ appPath = $paths.appPath; appVersion = $appVersion; configPath = $paths.configPath; profiles = @($profiles | Sort-Object @{Expression={ $_['scope'] }}, @{Expression={ $_['name'] }}, @{Expression={ $_['id'] }}); warnings = @($catalog.warnings); scannedAt = [DateTime]::UtcNow.ToString('o') }
}

if (-not $LibraryOnly) {
    [Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    try {
        $requestText = [Console]::In.ReadToEnd()
        if ($requestText.Length -gt 16384) { throw 'Orca request is too large.' }
        $result = Invoke-OrcaRequest ($requestText | ConvertFrom-Json)
        [Console]::Write(($result | ConvertTo-Json -Depth 100 -Compress))
    } catch {
        [Console]::Write((@{ error = $_.Exception.Message } | ConvertTo-Json -Compress))
        exit 1
    }
}
