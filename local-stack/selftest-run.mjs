// Ishga tushirish: npm run db:selftest:stack
// Serverni shu jarayon ichida ochib, selftest'ni ishga tushiradi
// va TOZA yopadi (hard kill WAL'ni buzadi — 2026-12-12 shu sabab pgdata
// nomuvofiq checkpoint bilan qulagan edi).
import { spawn } from 'node:child_process';
import { startStack } from './server.mjs';

const running = await startStack({ port: Number(process.env.KELESHEK_STACK_PORT ?? 54321), quiet: true });
const child = spawn(process.execPath, ['local-stack/selftest.mjs'], { stdio: 'inherit' });
const code = await new Promise(resolve => child.on('exit', c => resolve(c)));
await running.close();
process.exit(code ?? 0);
