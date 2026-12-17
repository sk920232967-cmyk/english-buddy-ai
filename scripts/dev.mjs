import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const isWin = process.platform === 'win32';

const serverProc = spawn(process.execPath, ['server/index.mjs'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env },
});

const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const clientProc = spawn(process.execPath, [viteBin], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env },
});

function shutdown() {
  if (!serverProc.killed) serverProc.kill();
  if (!clientProc.killed) clientProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

serverProc.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`Backend server exited with code ${code}`);
  }
});

clientProc.on('exit', (code) => {
  if (!serverProc.killed) serverProc.kill();
  process.exit(code ?? 0);
});
