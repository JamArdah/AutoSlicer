import { OrcaSetupPanel } from '../components/OrcaSetupPanel';

export function ConnectOrcaPage() {
  return <section className="settings-workspace"><header className="settings-workspace__header"><h2>Connect Orca</h2><p>Use your installed printer, filament, and process profiles.</p></header><OrcaSetupPanel /></section>;
}
