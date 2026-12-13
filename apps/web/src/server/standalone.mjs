import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const entry = fileURLToPath(new URL('../../../../scripts/standalone.ts', import.meta.url));
const child = spawn(process.execPath, ['--import', 'tsx', entry], { cwd: root, env: { ...process.env, VERCEL: '1' }, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
