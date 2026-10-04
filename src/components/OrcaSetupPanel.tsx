import { useEffect, useState } from 'react';
import { bedLabels, profilesForPrinter, type ProfileScope } from '../lib/orca';
import { compatibilityResult } from '../lib/profileCompatibility';
import { useOrca } from './OrcaContext';
import { FilamentSetup } from './FilamentSetup';
import { useFilaments } from './FilamentContext';

export function OrcaSetupPanel() {
  const orca = useOrca();
  const filaments = useFilaments();
  const [appPath, setAppPath] = useState(orca.appPath);
  const [configPath, setConfigPath] = useState(orca.configPath);
  const [version, setVersion] = useState(orca.orcaVersion);
  const [versionMessage, setVersionMessage] = useState('');
  const [search, setSearch] = useState<Record<ProfileScope, string>>({ machine: '', filament: '', process: '' });
  useEffect(() => { setAppPath(orca.appPath); setConfigPath(orca.configPath); }, [orca.appPath, orca.configPath]);
  const issues = orca.catalog?.profiles.filter(p => p.issue) ?? [];
  const printerNames = orca.printer ? [orca.printer.name, ...orca.printer.chain] : [];
  const unknownCompatibility = orca.catalog?.profiles.filter(p => p.scope !== 'machine' && (!p.compatiblePrinters.length || p.compatiblePrinters.some(name => printerNames.includes(name))) && compatibilityResult(p.compatibilityCondition, orca.printer?.compatibilitySettings ?? {}) === null).length ?? 0;
  return (
    <div className="orca-setup-panel">
      <section className="settings-card">
        <h4>Connect to your OrcaSlicer</h4>
        <p>Use printers and filaments enabled in Orca, your saved user presets, and compatible process profiles. Your current Orca selections are loaded automatically. Original files stay unchanged.</p>
        <form onSubmit={event => { event.preventDefault(); void orca.scan(appPath, configPath); }}>
          <label>OrcaSlicer executable<input value={appPath} onChange={event => setAppPath(event.target.value)} placeholder="Leave blank to detect OrcaSlicer" disabled={orca.scanning} /></label>
          <label>Configuration folder<input value={configPath} onChange={event => setConfigPath(event.target.value)} placeholder="Leave blank to use %APPDATA%\OrcaSlicer" disabled={orca.scanning} /></label>
          <div className="orca-setup-actions">
            <button className="settings-button" type="submit" disabled={orca.scanning}>{orca.scanning ? 'Reading Orca profiles…' : 'Connect / Rescan profiles'}</button>
            <button className="settings-button" type="button" disabled={orca.scanning} onClick={() => void orca.scan('', '')}>Auto-detect</button>
          </div>
        </form>
        {orca.scanning ? <p role="status">Reading installed defaults and user presets, then resolving inheritance. Large profile libraries can take a minute.</p> : null}
        {orca.error ? <p className="orca-error" role="alert">{orca.error}</p> : null}
        {orca.storageError ? <p className="orca-error" role="alert">{orca.storageError}</p> : null}
        {orca.catalog ? <p className="orca-status" role="status">Connected · {orca.catalog.profiles.filter(p => p.scope === 'machine' && !p.issue).length} printers · {orca.catalog.profiles.filter(p => p.scope === 'filament' && !p.issue).length} filaments · {orca.catalog.profiles.filter(p => p.scope === 'process' && !p.issue).length} processes<br />Scanned {new Date(orca.catalog.scannedAt).toLocaleString()}</p> : null}
      </section>
      {orca.catalog ? (
        <section className="settings-card">
          <h4>Choose your base setup</h4>
          <p>Orca version: {orca.orcaVersion || 'Not detected'}. Registry-based changes require a supported version.</p>
          {!orca.catalog.appVersion && <><label>Confirm installed Orca version<input value={version} maxLength={30} onChange={e => setVersion(e.target.value)} placeholder="Version from Orca’s About dialog"/></label><button onClick={() => { try { orca.confirmVersion(version.trim()); setVersionMessage('Version saved for this installation. Check it again after updating Orca.'); } catch (e) { setVersionMessage(String(e)); } }}>Confirm Orca version</button>{versionMessage && <p role="status">{versionMessage}</p>}</>}
          {(['machine', 'filament', 'process'] as ProfileScope[]).map(scope => (
            <div key={scope}><label>Search {scope === 'machine' ? 'printers' : scope === 'filament' ? 'filaments' : 'processes'}<input type="search" value={search[scope]} onChange={e => setSearch(current => ({ ...current, [scope]: e.target.value }))}/></label><label>{scope === 'machine' ? 'Printer / nozzle variant' : scope === 'filament' ? 'Filament profile' : 'Process profile'}
              <select aria-label={scope === 'machine' ? 'Printer / nozzle variant' : scope === 'filament' ? 'Filament profile' : 'Process profile'} value={orca.selection[scope]} disabled={scope !== 'machine' && !orca.printer} onChange={event => { orca.choose(scope,event.target.value); if (scope === 'filament' && filaments.slots.length) { const p = orca.catalog?.profiles.find(p => p.id === event.target.value); filaments.changeSlot(0,{profileId:p?.id ?? '',profileName:p?.name ?? ''}); } }}>
                <option value="">Select {scope === 'machine' ? 'a printer' : `a ${scope} profile`}</option>
                {profilesForPrinter(orca.catalog, scope, orca.printer).filter(profile => profile.id === orca.selection[scope] || profile.name.toLowerCase().includes(search[scope].toLowerCase())).map(profile => <option key={profile.id} value={profile.id} disabled={!!profile.issue}>{profile.name} · {profile.source === 'user' ? `User / ${profile.account}` : profile.vendor}{profile.issue ? ' (unavailable)' : ''}</option>)}
              </select>
            </label></div>
          ))}
          <label>Bed surface<select aria-label="Bed surface" value={orca.selection.bed} disabled={!orca.filament} onChange={event => orca.choose('bed', event.target.value)}>
            <option value="">Select a bed surface</option>
            {orca.filament?.bedKeys.filter(key => bedLabels[key]).map(key => <option key={key} value={key}>{bedLabels[key]}</option>)}
          </select></label>
          {orca.filament && !orca.filament.bedKeys.length ? <p className="orca-error">This filament profile has no supported bed-temperature fields. Bed selection is unavailable.</p> : null}
          {orca.buildVolume ? <p>Build volume: {orca.buildVolume.width} × {orca.buildVolume.depth} × {orca.buildVolume.height} mm · Nozzle: {orca.printer?.nozzleDiameters.join(', ') || 'not specified'} mm</p> : null}
          {orca.printer && unknownCompatibility > 0 && <p className="orca-warning">{unknownCompatibility} otherwise matching profiles have unsupported compatibility expressions and are excluded. Check their availability in Orca.</p>}
          {orca.printer && orca.setupIssue && <p className="orca-error" role="alert">{orca.setupIssue}</p>}
          {orca.resolving ? <p role="status">Loading selected profile values…</p> : null}
          {orca.resolveError ? <p className="orca-error" role="alert">{orca.resolveError}</p> : null}
          {orca.ready ? <p className="orca-status" role="status">Base setup loaded and saved locally. Use Export 3MF to save your model with these base profiles. Optimization remains mock-only.</p> : null}
          {orca.resolved.length ? <details><summary>Resolved profile details</summary>{orca.resolved.map(profile => <p key={profile.id}>{orca.catalog?.profiles.find(p => p.id === profile.id)?.name}: {Object.keys(profile.settings).length} fields · {profile.chain.length ? `Inherits ${profile.chain.join(' → ')}` : 'No parent profile'}</p>)}</details> : null}
        </section>
      ) : null}
      <FilamentSetup />
      {issues.length > 0 || orca.catalog?.warnings.length ? <details className="settings-card"><summary>Scan diagnostics ({issues.length + (orca.catalog?.warnings.length ?? 0)})</summary><p>Unavailable profiles are excluded from usable counts and cannot be selected.</p><ul>{issues.map(p => <li key={p.id}>{p.name}: {p.issue}</li>)}{orca.catalog?.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></details> : null}
    </div>
  );
}
