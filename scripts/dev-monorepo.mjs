import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT, 'backend');

const BACKEND_PORT = Number(process.env.PORT || 8080);
const HEALTH_URL = `http://127.0.0.1:${BACKEND_PORT}/api/health`;
const WAIT_TIMEOUT_MS = 18_000;

const C = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  dim: '\x1b[2m',
};

function logPrefix(tag, color, chunk, isErr = false) {
  const lines = chunk.toString().split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const out = `${color}[${tag}]${C.reset} ${line}\n`;
    if (isErr) process.stderr.write(out);
    else process.stdout.write(out);
  }
}

function probeHealth() {
  return new Promise((resolve) => {
    const req = http.get(HEALTH_URL, { timeout: 1500 }, (res) => {
      res.resume();
      resolve(res.statusCode && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForBackend(backendProc) {
  const start = Date.now();
  while (Date.now() - start < WAIT_TIMEOUT_MS) {
    if (backendProc.exitCode !== null) return false;
    if (await probeHealth()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

const children = [];

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
}

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${C.dim}[monorepo] Stopping backend & frontend...${C.reset}`);
  for (const child of children) killTree(child);
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

async function main() {
  const tscBin = path.join(BACKEND_DIR, 'node_modules', 'typescript', 'bin', 'tsc');
  const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

  // 1. Build NestJS backend first
  console.log(`${C.cyan}[monorepo]${C.reset} Step 1/3 — Compiling NestJS backend...`);
  const initialBuild = spawnSync(process.execPath, [tscBin, '-p', 'tsconfig.json'], {
    cwd: BACKEND_DIR,
    stdio: 'inherit',
  });
  if (initialBuild.status !== 0) {
    console.error(`${C.red}[monorepo] Backend TypeScript build failed.${C.reset}`);
    process.exit(initialBuild.status || 1);
  }

  // 2. Start NestJS backend (+ TypeScript watch for live backend edits)
  console.log(`${C.cyan}[monorepo]${C.reset} Step 2/3 — Starting NestJS backend on http://localhost:${BACKEND_PORT} ...`);
  const backendTscWatch = spawn(
    process.execPath,
    [tscBin, '-p', 'tsconfig.json', '--watch', '--preserveWatchOutput'],
    { cwd: BACKEND_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  children.push(backendTscWatch);
  backendTscWatch.stderr.on('data', (d) => logPrefix('backend:tsc', C.yellow, d, true));

  const backendProc = spawn(
    process.execPath,
    ['--watch', path.join('dist', 'main.js')],
    { cwd: BACKEND_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  children.push(backendProc);
  backendProc.stdout.on('data', (d) => logPrefix('backend', C.cyan, d));
  backendProc.stderr.on('data', (d) => logPrefix('backend', C.red, d, true));

  const healthy = await waitForBackend(backendProc);
  if (healthy) {
    console.log(`${C.green}[monorepo]${C.reset} Backend is ready at ${HEALTH_URL}`);
  } else {
    console.log(
      `${C.yellow}[monorepo]${C.reset} Backend did not report healthy within ${WAIT_TIMEOUT_MS / 1000}s ` +
        `(check PostgreSQL connection in backend/.env). Continuing to start frontend...`
    );
  }

  // 3. Start Next.js Frontend
  console.log(`${C.green}[monorepo]${C.reset} Step 3/3 — Starting Next.js frontend on http://localhost:3000 ...`);
  const frontendProc = spawn(process.execPath, [nextBin, 'dev', '-p', '3000'], {
    cwd: ROOT,
    stdio: ['inherit', 'pipe', 'pipe'],
  });
  children.push(frontendProc);
  frontendProc.stdout.on('data', (d) => logPrefix('frontend', C.green, d));
  frontendProc.stderr.on('data', (d) => logPrefix('frontend', C.yellow, d, true));

  frontendProc.on('exit', (code) => {
    shutdown(code ?? 0);
  });
}

main().catch((err) => {
  console.error(`${C.red}[monorepo] Startup error:${C.reset}`, err);
  shutdown(1);
});
