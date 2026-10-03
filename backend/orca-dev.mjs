import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scannerPath = fileURLToPath(new URL('./orca.ps1', import.meta.url));

export function readOrca(request) {
  return new Promise((resolve, reject) => {
    const child = execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scannerPath],
      { windowsHide: true, timeout: 120000, maxBuffer: 24 * 1024 * 1024, encoding: 'utf8' }, (error, stdout) => {
        try {
          const result = JSON.parse(stdout.replace(/^\uFEFF/, ''));
          if (error || result.error) reject(new Error(result.error || 'The Orca scan failed.'));
          else resolve(result);
        } catch {
          reject(new Error(error?.killed ? 'Orca scan timed out. Choose a smaller profile folder.' : 'The Windows Orca scanner could not run.'));
        }
      });
    child.stdin.on('error', () => reject(new Error('Could not send the local Orca scan request.')));
    child.stdin.end(JSON.stringify(request));
  });
}

// Development only: browser preview uses the same read-only scanner as Tauri.
export function orcaDevPlugin() {
  return {
    name: 'autoslicer-orca-read',
    configureServer(server) {
      server.middlewares.use('/__autoslicer/orca', async (req, res) => {
        const origin = req.headers.origin;
        const expected = `http://${req.headers.host}`;
        if (req.method !== 'POST' || origin !== expected || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(expected)
          || !req.headers['content-type']?.startsWith('application/json')) {
          res.writeHead(403).end();
          return;
        }
        try {
          let body = '';
          for await (const chunk of req) {
            body += chunk.toString();
            if (Buffer.byteLength(body) > 16384) throw new Error('Orca request is too large.');
          }
          const result = await readOrca(JSON.parse(body));
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(result));
        } catch (error) {
          res.writeHead(400, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({ error: error.message }));
        }
      });
    }
  };
}
