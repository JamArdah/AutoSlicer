import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readOrca } from './orca-dev.mjs';
import { profilesForPrinter } from '../src/lib/orca.ts';

test('profile choices follow custom printer ancestry and exclude explicit mismatches', () => {
  const printer = { name: 'My Printer', chain: ['base', 'Printer'] };
  const catalog = { profiles: [
    { id: 'inherited', scope: 'filament', compatiblePrinters: ['Printer'] },
    { id: 'other', scope: 'filament', compatiblePrinters: ['Other Printer'] },
    { id: 'generic', scope: 'filament', compatiblePrinters: [] },
    { id: 'process', scope: 'process', compatiblePrinters: ['Printer'] }
  ] };
  assert.deepEqual(profilesForPrinter(catalog, 'filament', printer).map(p => p.id), ['inherited', 'generic']);
  assert.deepEqual(profilesForPrinter(catalog, 'filament'), []);
});

test('read-only scanner resolves cached/user inheritance and rejects unsafe or incomplete setups', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'autoslicer-orca-test-'));
  const appPath = path.join(root, 'OrcaSlicer', 'orca-slicer.exe');
  const configPath = path.join(root, 'config');
  const written = new Map();
  async function file(relative, content) {
    const target = path.join(root, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content); written.set(target, content); return target;
  }
  const json = (relative, value) => file(relative, JSON.stringify(value));
  try {
    await file('OrcaSlicer/orca-slicer.exe', 'Synthetic scanner fixture; never executed.');
    await mkdir(configPath);
    await file('config/OrcaSlicer.conf', JSON.stringify({ models: [{ model: 'Fixture printer', nozzle_diameter: '0.6', vendor: 'Test' }], filaments: ['PLA'], presets: { machine: 'My Printer' }, orca_presets: [{ machine: 'My Printer', filament: 'PLA', filament_01: 'Active second', filament_colors: '#112233,#445566', process: 'Standard', curr_bed_type: '4' }], private_choices: { '': 'valid-empty-key' }, access_code: 'private-fixture-value' }) + '\n# Orca footer');
    const system = 'OrcaSlicer/resources/profiles/Test';
    await json(`${system}/machine/base.json`, { name: 'base', type: 'machine', instantiation: 'false', printable_area: ['-10x-20', '190x-20', '190x80', '-10x80'], printable_height: '180', nozzle_diameter: ['0.4'], mystery_setting: ['keep me'] });
    await json('config/system/Test/machine/base.json', { name: 'base', type: 'machine', instantiation: 'false', printer_model: 'Fixture printer', printable_area: ['-10x-20', '190x-20', '190x80', '-10x80'], bed_exclude_area: ['-10x-20','10x-20','10x0','-10x0'], printable_height: '210', nozzle_diameter: ['0.6'], mystery_setting: ['keep me'] });
    await json(`${system}/machine/Printer.json`, { name: 'Printer', type: 'machine', instantiation: 'true', inherits: 'base' });
    await json(`${system}/machine/Other.json`, { name: 'Other Printer', type: 'machine', instantiation: 'true', printer_model: 'Disabled model', inherits: 'base' });
    await json(`${system}/filament/Disabled.json`, { name: 'Disabled filament', type: 'filament', instantiation: 'true', compatible_printers: ['My Printer'], filament_type: ['ABS'] });
    const userId = await json('config/user/account/machine/My Printer.json', { name: 'My Printer', inherits: 'Printer', printable_height: '190' });
    const emptyId = await json('config/user/account/machine/Empty exclusion.json', { name: 'Empty exclusion', inherits: 'Printer', bed_exclude_area: [] });
    const zeroId = await json('config/user/account/machine/Zero exclusion.json', { name: 'Zero exclusion', inherits: 'Printer', bed_exclude_area: ['0x0','0x0','0x0','0x0'] });
    const malformedId = await json('config/user/account/machine/Bad exclusion.json', { name: 'Bad exclusion', inherits: 'Printer', bed_exclude_area: ['not-a-point'] });
    await json('config/user/old-account/machine/Old Printer.json', { name: 'Old Printer', inherits: 'Printer', printable_height: '190' });
    await json(`${system}/filament/PLA.json`, { name: 'PLA', type: 'filament', instantiation: 'true', compatible_printers: ['My Printer'], filament_type: ['PLA'], textured_plate_temp: ['60'] });
    await json(`${system}/process/Standard.json`, { name: 'Standard', type: 'process', instantiation: 'true', layer_height: '0.2', compatible_printers: ['My Printer'] });
    await json(`${system}/process/Missing.json`, { name: 'Missing', type: 'process', instantiation: 'true', inherits: 'absent' });
    await json(`${system}/process/Cycle A.json`, { name: 'Cycle A', type: 'process', instantiation: 'true', inherits: 'Cycle B' });
    await json(`${system}/process/Cycle B.json`, { name: 'Cycle B', type: 'process', instantiation: 'false', inherits: 'Cycle A' });
    await json(`${system}/process/Bad inherit.json`, { name: 'Bad inherit', type: 'process', instantiation: 'true', inherits: ['unsupported'] });
    await file(`${system}/filament/Corrupt.json`, '{invalid');
    await file('config/log/private.json', 'not a profile');
    const scan = await readOrca({ action: 'scan', appPath, configPath });
    const printer = scan.profiles.find(p => p.id === userId);
    assert.deepEqual(printer.buildVolume, { width: 200, depth: 100, height: 190, minX: -10, minY: -20, polygon: [[-10,-20],[190,-20],[190,80],[-10,80]], exclusions: [[[-10,-20],[10,-20],[10,0],[-10,0]]] });
    assert.deepEqual(printer.nozzleDiameters, ['0.6']);
    assert.deepEqual(scan.profiles.find(p => p.id === emptyId).buildVolume.exclusions, []);
    assert.deepEqual(scan.profiles.find(p => p.id === zeroId).buildVolume.exclusions, []);
    assert.match(scan.profiles.find(p => p.id === malformedId).buildVolume.exclusionError, /invalid bed exclusion/);
    assert.deepEqual(printer.compatibilitySettings.nozzle_diameter, ['0.6']);
    assert.equal(printer.issue, null);
    assert.equal(printer.account, 'account');
    assert.deepEqual(printer.chain, ['base', 'Printer']);
    assert.deepEqual(scan.profiles.filter(p => p.scope === 'process').map(p => p.name), ['Standard']);
    assert.equal(JSON.stringify(scan).includes('private-fixture-value'), false);
    assert.deepEqual(scan.current, { machine: 'My Printer', filament: 'PLA', process: 'Standard', curr_bed_type: '4' });
    assert.equal(scan.profiles.some(p => ['Other Printer', 'Disabled filament', 'Old Printer'].includes(p.name)), false);
    for (const [name, pattern] of [['Missing', /Missing or ambiguous/], ['Cycle A', /cycle/i], ['Bad inherit', /Unsupported inheritance/]]) await assert.rejects(readOrca({ action: 'resolve', appPath, configPath, ids: [path.join(root, system, 'process', `${name}.json`)] }), pattern);
    assert.equal(scan.warnings.length, 1);
    assert.deepEqual(scan.profiles.find(p => p.name === 'PLA').bedKeys, ['textured_plate_temp']);
    const resolved = await readOrca({ action: 'resolve', appPath, configPath, ids: [userId] });
    assert.deepEqual(resolved.profiles[0].settings.mystery_setting, ['keep me']);
    assert.equal(resolved.profiles[0].settings.printable_height, '190');
    await assert.rejects(readOrca({ action: 'resolve', appPath, configPath, ids: [path.join(root, 'config/log/private.json')] }), /no longer exists/);
    await assert.rejects(readOrca({ action: 'scan', appPath: '\\\\server\\orca.exe', configPath }), /local Windows drive/);
    await assert.rejects(readOrca({ action: 'scan', appPath: path.join(root, 'missing.exe'), configPath }), /executable/);
    for (const [target, content] of written) assert.equal(await readFile(target, 'utf8'), content, 'Scanner must not change source files');
  } finally {
    // Delete only the exact test-owned temporary directory after checking its resolved boundary.
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith('autoslicer-orca-test-'));
    await rm(root, { recursive: true, force: true });
  }
});
