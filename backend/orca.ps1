param([switch]$LibraryOnly)

# AutoSlicer-owned Windows interop. Reads profiles; never writes user Orca data.
Set-StrictMode -Version 3
$ErrorActionPreference = 'Stop'

function Get-Field($Object, [string]$Name) {
    if ($null -eq $Object) { return $null }
    if ($Object -is [System.Collections.IDictionary]) { return $Object[$Name] }
    $property = $Object.PSObject.Properties[$Name]
    if ($null -ne $property) { return $property.Value }
    return $null
}

function Read-OrcaRuntimeDefaults($Paths) {
    # Ask the installed application for defaults; do not invent a setting registry.
    # An isolated AutoSlicer-owned temporary data directory protects the user's
    # configuration. Exporting settings performs no slicing or printer operation.
    $taskTempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    $taskDir = [IO.Path]::GetFullPath((Join-Path $taskTempRoot ('AutoSlicer-Orca-defaults-' + [Guid]::NewGuid().ToString('N'))))
    if (-not $taskDir.StartsWith($taskTempRoot, [StringComparison]::OrdinalIgnoreCase)) { throw 'Unsafe defaults output directory.' }
    New-Item -ItemType Directory -Path $taskDir | Out-Null
    try {
        $settingsPath = Join-Path $taskDir 'defaults.json'
        $process = Start-Process -FilePath $Paths.appPath -ArgumentList @('--datadir', ('"' + $taskDir + '"'), '--export-settings', ('"' + $settingsPath + '"')) -WindowStyle Hidden -RedirectStandardOutput (Join-Path $taskDir 'out.txt') -RedirectStandardError (Join-Path $taskDir 'err.txt') -PassThru
        # Keep the process handle open: Windows PowerShell 5 otherwise sometimes
        # reports a null ExitCode after a fast process has already exited.
        $processHandle = $process.Handle
        if (-not $process.WaitForExit(15000)) { $process.Kill(); throw 'Orca defaults export timed out. Choose matching filament profiles or reconnect Orca.' }
        $process.WaitForExit()
        $process.Refresh()
        if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $settingsPath) -or (Get-Item -LiteralPath $settingsPath).Length -gt 8MB) { throw 'Orca could not export default setting values. Choose matching filament profiles or reconnect Orca.' }
        return Get-Content -LiteralPath $settingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
    } finally {
        # Only this freshly created, checked temporary directory is removed.
        if ($taskDir.StartsWith($taskTempRoot, [StringComparison]::OrdinalIgnoreCase)) { Remove-Item -LiteralPath $taskDir -Recurse -Force }
    }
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
    Add-Type -AssemblyName System.Web.Extensions
    $parser = [Web.Script.Serialization.JavaScriptSerializer]::new()
    $parser.MaxJsonLength = 4MB
    $parser.RecursionLimit = 100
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
                    $raw = $parser.DeserializeObject([IO.File]::ReadAllText($file.FullName))
                    if ($raw -isnot [Collections.IDictionary]) { throw 'expected a JSON object' }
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
    $parentName = $Entry.raw['inherits']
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
    foreach ($key in $Entry.raw.Keys) { $settings[$key] = $Entry.raw[$key] }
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
    $volume = @{ width = $width; depth = $depth; height = $height; minX = $minX; minY = $minY; polygon = $points; exclusions = @() }
    $excluded = @()
    $exclusionValues = $(if ($Settings.ContainsKey('bed_exclude_area') -and $null -ne $Settings['bed_exclude_area']) { @($Settings['bed_exclude_area']) } else { @() })
    foreach ($point in @($exclusionValues)) {
        if ($null -eq $point) { continue }
        if ($point -isnot [string] -or $point -notmatch '^(-?\d+(?:\.\d+)?)x(-?\d+(?:\.\d+)?)$' -or $excluded.Count -ge 512) {
            $volume.exclusionError = 'The printer has unsupported or invalid bed exclusion data. Correct its Orca profile before exporting.'
            return $volume
        }
        $excluded += ,@([double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture), [double]::Parse($Matches[2], [Globalization.CultureInfo]::InvariantCulture))
    }
    # Orca commonly represents an unused exclusion as four identical zero points.
    if ($excluded.Count -gt 0 -and @($excluded | Where-Object { $_[0] -ne 0 -or $_[1] -ne 0 }).Count -gt 0) {
        if ($excluded.Count -lt 3) { $volume.exclusionError = 'The printer bed exclusion has fewer than three points. Correct its Orca profile.' }
        else { $volume.exclusions = @(,$excluded) }
    }
    return $volume
}

function Read-OrcaChoices($Paths, $Catalog) {
    # Project only preset choices. Never return the rest of this file (credentials/devices).
    $path = Join-Path $Paths.configPath 'OrcaSlicer.conf'
    $result = @{ models = @(); filaments = @(); current = @{ machine = ''; filament = ''; process = ''; curr_bed_type = '' }; currentFilaments = @(); currentColors = @(); available = $false; account = '' }
    try {
        $file = Get-Item -LiteralPath $path
        if ($file.Length -gt 4MB -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid choices file.' }
        $text = [IO.File]::ReadAllText($path)
        # Orca appends comment-only lines after the JSON document.
        # Windows PowerShell's ConvertFrom-Json rejects Orca's valid empty object keys.
        # The .NET dictionary parser accepts them without interpreting any content.
        Add-Type -AssemblyName System.Web.Extensions
        $parser = [Web.Script.Serialization.JavaScriptSerializer]::new()
        $parser.MaxJsonLength = 4MB
        $parser.RecursionLimit = 100
        $config = $parser.DeserializeObject(($text -replace '(?m)^\s*#.*$', ''))
        $result.models = @(Get-Field $config 'models')
        $result.filaments = @(Get-Field $config 'filaments' | Where-Object { $_ -is [string] })
        $presets = Get-Field $config 'presets'
        $machine = [string](Get-Field $presets 'machine')
        $bundles = @(Get-Field $config 'orca_presets' | Where-Object { (Get-Field $_ 'machine') -eq $machine })
        $bundle = $(if ($bundles.Count -eq 1) { $bundles[0] } else { $presets })
        foreach ($key in @('machine', 'filament', 'process', 'curr_bed_type')) { $result.current[$key] = [string](Get-Field $bundle $key) }
        $result.current.machine = $machine
        $selectedFilaments = [Collections.Generic.List[string]]::new()
        if ($result.current.filament) { $selectedFilaments.Add($result.current.filament) }
        for ($slotIndex = 1; $slotIndex -lt 64; $slotIndex++) {
            $slotKey = 'filament_{0:D2}' -f $slotIndex
            $slotName = [string](Get-Field $bundle $slotKey)
            if (-not $slotName) { break }
            $selectedFilaments.Add($slotName)
        }
        $result.currentFilaments = @($selectedFilaments)
        $result.currentColors = @(([string](Get-Field $bundle 'filament_colors')) -split ',' | Where-Object { $_ -match '^#[0-9a-fA-F]{6}$' })
        $accounts = @($Catalog.entries | Where-Object { $_.source -eq 'user' -and $_.scope -eq 'machine' -and $_.name -eq $machine } | ForEach-Object { $_.account } | Select-Object -Unique)
        $accountMatched = $accounts.Count -gt 0
        foreach ($scope in @('filament', 'process')) {
            $matches = @($Catalog.entries | Where-Object { $_.source -eq 'user' -and $_.scope -eq $scope -and $_.name -eq $result.current[$scope] } | ForEach-Object { $_.account } | Select-Object -Unique)
            if ($matches.Count -gt 0) { $accounts = $(if ($accountMatched) { @($accounts | Where-Object { $matches -contains $_ }) } else { $matches }); $accountMatched = $true }
        }
        $accounts = @($accounts)
        if ($accounts.Count -eq 1) { $result.account = $accounts[0] }
        elseif ($accounts.Count -gt 1) { $Catalog.warnings.Add('Current presets match more than one Orca account. User choices retain their account labels so you can identify them.') }
        $result.available = $true
    } catch { $Catalog.warnings.Add('Orca enabled preset choices could not be read. Only your saved user presets are shown. Open Orca, select your printers and filaments, then rescan.') }
    return $result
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
        if ($requestedIds -isnot [array] -or $requestedIds.Count -gt 66) { throw 'Select at most 64 filament profiles plus a printer and process.' }
        $profiles = [Collections.Generic.List[object]]::new()
        foreach ($id in $requestedIds) {
            if (-not $catalog.byId.ContainsKey([string]$id)) { throw 'The selected profile no longer exists. Rescan Orca profiles.' }
            $entry = $catalog.byId[[string]$id]
            $resolved = Resolve-OrcaProfile $entry $catalog
            $profiles.Add(@{ id = $entry.id; scope = $entry.scope; settings = $resolved.settings; chain = @($resolved.chain) })
        }
        $filamentProfiles = @($profiles | Where-Object { $_.scope -eq 'filament' })
        $defaults = $null
        $nozzleVectorKeys = @('extruder_type','nozzle_volume_type','nozzle_flush_dataset')
        foreach ($profile in @($profiles | Where-Object { $_.scope -eq 'machine' })) {
            $nozzleCount = @(Get-Field $profile.settings 'nozzle_diameter').Count
            if ($nozzleCount -le 1) { continue }
            if ($null -eq $defaults) { $defaults = Read-OrcaRuntimeDefaults $paths }
            $profile.projectDefaults = @{}
            foreach ($key in $nozzleVectorKeys) {
                if ($profile.settings.ContainsKey($key)) { $value = $profile.settings[$key] }
                else { $property = $defaults.PSObject.Properties[$key]; if ($null -eq $property) { continue }; $value = $property.Value }
                if ($value -isnot [array]) { throw "Invalid per-nozzle field '$key' in Orca." }
                if ($value.Count -eq 1) { $profile.projectDefaults[$key] = @(for ($index = 0; $index -lt $nozzleCount; $index++) { $value[0] }) }
                elseif ($value.Count -ne $nozzleCount) { throw "The printer field '$key' does not match its nozzle count. Correct the preset in Orca." }
            }
        }
        if ($filamentProfiles.Count -gt 1) {
            $keys = @($filamentProfiles | ForEach-Object { $_.settings.Keys } | Select-Object -Unique)
            $missing = @($keys | Where-Object { $key = $_; @($filamentProfiles | Where-Object { -not $_.settings.ContainsKey($key) }).Count -gt 0 })
            $ignored = @('setting_id','filament_id','inherits','name','from','type','description','version','instantiation','compatible_printers','compatible_prints','compatible_printers_condition','compatible_prints_condition')
            $missing = @($missing | Where-Object { $ignored -notcontains $_ })
            if ($missing.Count -gt 0) {
                if ($null -eq $defaults) { $defaults = Read-OrcaRuntimeDefaults $paths }
                foreach ($profile in $filamentProfiles) {
                    $profile.originalSettings = @{} + $profile.settings
                    $profile.defaultsApplied = @()
                    foreach ($key in $missing) {
                        if ($profile.settings.ContainsKey($key)) { continue }
                        $property = $defaults.PSObject.Properties[$key]
                        if ($null -eq $property) { throw "Orca provides no default for filament field '$key'. Choose profiles with matching structures." }
                        # Keep one-item JSON arrays as arrays; function/pipeline
                        # output enumeration would turn ["0"] into scalar "0".
                        $value = $property.Value
                        $profile.settings[$key] = $value
                        $profile.defaultsApplied += $key
                    }
                }
            }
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
            printerModel = [string](Get-Field $settings 'printer_model')
            compatibilitySettings = @{ printer_model = $settings['printer_model']; nozzle_diameter = $settings['nozzle_diameter']; printer_notes = $settings['printer_notes']; printer_vendor = $settings['printer_vendor'] }
            bedKeys = $beds; buildVolume = $volume; chain = $chain; issue = $issue
        })
    }
    if ($profiles.Count -eq 0) { throw 'No usable profile files found. Check the installation and configuration folders.' }
    $choices = Read-OrcaChoices $paths $catalog
    $machines = @($profiles | Where-Object {
        if ($_.scope -ne 'machine') { return $false }
        if ($_.source -eq 'user' -and $choices.account -and $_.account -ne $choices.account) { return $false }
        if ($_.name -eq $choices.current.machine) { return $true }
        foreach ($model in $choices.models) {
            if ($_.printerModel -ne [string](Get-Field $model 'model')) { continue }
            $nozzles = ([string](Get-Field $model 'nozzle_diameter')) -split ';'
            $variant = (@($_.nozzleDiameters | Select-Object -Unique) -join '+')
            if ($nozzles -contains $variant) { return $true }
        }
        # Without an enabled list, user-authored profiles are the only known choices.
        return (-not $choices.available -and $_.source -eq 'user')
    })
    $machineNames = @($machines | ForEach-Object { $_.name; $_.chain })
    $filtered = @($profiles | Where-Object {
        if ($_.source -eq 'user' -and $choices.account -and $_.account -ne $choices.account) { return $false }
        if ($_.scope -eq 'machine') { return @($machines | ForEach-Object { $_.id }) -contains $_.id }
        if ($_.issue) { return $_.source -eq 'user' }
        $compatible = $_.compatiblePrinters.Count -eq 0 -or @($_.compatiblePrinters | Where-Object { $machineNames -contains $_ }).Count -gt 0
        if (-not $compatible) { return $false }
        if ($_.source -eq 'user' -or $_.name -eq $choices.current[$_.scope] -or ($_.scope -eq 'filament' -and $choices.currentFilaments -contains $_.name)) { return $true }
        if ($_.scope -eq 'filament') { return @(@($_.name) + @($_.chain) | Where-Object { $choices.filaments -contains $_ }).Count -gt 0 }
        return $choices.available
    })
    $version = [string](Get-Item -LiteralPath $paths.appPath).VersionInfo.ProductVersion
    $appVersion = $(if ($version -match '(\d+\.\d+\.\d+)') { $Matches[1] } else { '' })
    return @{ appPath = $paths.appPath; appVersion = $appVersion; configPath = $paths.configPath; current = $choices.current; currentFilaments = $choices.currentFilaments; currentColors = $choices.currentColors; profiles = @($filtered | Sort-Object @{Expression={ if ($_.source -eq 'user') { 0 } else { 1 } }}, @{Expression={ $_['scope'] }}, @{Expression={ $_['name'] }}, @{Expression={ $_['id'] }}); warnings = @($catalog.warnings); scannedAt = [DateTime]::UtcNow.ToString('o') }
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
