import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '8080', 10);
const HOST = process.env.HOST || '0.0.0.0';
const DIST_DIR = path.resolve(process.env.DIST_DIR || path.join(__dirname, '..', 'dist'));
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(__dirname, '..', 'data', 'visits.db'));
const INITIAL_VISITS = Math.max(0, Number.parseInt(process.env.INITIAL_VISITS || '0', 10) || 0);

// Ensure SQLite data directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS site_stats (
    key TEXT PRIMARY KEY,
    total_visits INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_visits (
    day TEXT PRIMARY KEY,
    visits INTEGER NOT NULL DEFAULT 0
  );
`);

const nowIso = () => new Date().toISOString();
const todayKey = () => new Date().toISOString().slice(0, 10);

db.prepare(
  `INSERT OR IGNORE INTO site_stats (key, total_visits, updated_at) VALUES ('global', ?, ?)`
).run(INITIAL_VISITS, nowIso());

const selectTotalStmt = db.prepare(`SELECT total_visits FROM site_stats WHERE key = 'global'`);
const selectTodayStmt = db.prepare(`SELECT visits FROM daily_visits WHERE day = ?`);
const incrementTotalStmt = db.prepare(
  `UPDATE site_stats SET total_visits = total_visits + 1, updated_at = ? WHERE key = 'global'`
);
const upsertTodayStmt = db.prepare(`
  INSERT INTO daily_visits (day, visits) VALUES (?, 1)
  ON CONFLICT(day) DO UPDATE SET visits = visits + 1
`);

function getVisitStats() {
  const totalRow = selectTotalStmt.get();
  const todayRow = selectTodayStmt.get(todayKey());
  return {
    total: Number(totalRow?.total_visits ?? 0),
    today: Number(todayRow?.visits ?? 0),
  };
}

function recordVisit() {
  const day = todayKey();
  const ts = nowIso();
  db.exec('BEGIN IMMEDIATE');
  try {
    incrementTotalStmt.run(ts);
    upsertTodayStmt.run(day);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return getVisitStats();
}

// Lightweight per-IP rate limiting for POST /api/visits (max 15 hits / 60s)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_HITS = 15;
const rateBucket = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_HITS;
}

// Periodic cleanup to keep memory bounded
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateBucket) {
    if (now > entry.resetAt) rateBucket.delete(ip);
  }
}, RATE_WINDOW_MS).unref();

const BOT_UA_PATTERN = /bot|crawl|spider|slurp|bingpreview|lighthouse|headless|wget|curl/i;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.xml',
]);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function getCacheControl(urlPath) {
  if (urlPath.startsWith('/assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (
    urlPath === '/' ||
    urlPath === '/index.html' ||
    urlPath === '/sw.js' ||
    urlPath === '/manifest.webmanifest'
  ) {
    return 'no-store, no-cache, must-revalidate';
  }
  if (/\.(?:png|jpe?g|svg|ico|webp|woff2?)$/i.test(urlPath)) {
    return 'public, max-age=2592000';
  }
  return 'no-cache';
}

function serveFile(req, res, filePath, urlPath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
  } catch {
    return false;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = getCacheControl(urlPath);
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const shouldGzip = COMPRESSIBLE_EXTS.has(ext) && stat.size >= 1024 && acceptEncoding.includes('gzip');

  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  };

  if (shouldGzip) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  } else {
    headers['Content-Length'] = stat.size;
  }

  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });

  if (shouldGzip) {
    stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
  } else {
    stream.pipe(res);
  }
  return true;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  // Health check endpoint (verifies DB is readable)
  if (pathname === '/healthz') {
    try {
      getVisitStats();
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end('ok\n');
    } catch {
      res.writeHead(503, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('db error\n');
    }
    return;
  }

  // Self-hosted SQLite Visitor Counter API
  if (pathname === '/api/visits') {
    if (req.method === 'GET') {
      try {
        sendJson(res, 200, getVisitStats());
      } catch {
        sendJson(res, 500, { error: 'Failed to read visitor stats' });
      }
      return;
    }

    if (req.method === 'POST') {
      try {
        const ua = String(req.headers['user-agent'] || '');
        const ip = getClientIp(req);
        if (BOT_UA_PATTERN.test(ua) || isRateLimited(ip)) {
          sendJson(res, 200, getVisitStats());
          return;
        }
        sendJson(res, 200, recordVisit());
      } catch {
        sendJson(res, 500, { error: 'Failed to record visit' });
      }
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  // Reject unknown /api/* routes with 404 JSON
  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  // Static files + SPA fallback
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, SECURITY_HEADERS);
    res.end('Method Not Allowed');
    return;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(DIST_DIR, relativePath);

  // Prevent directory traversal outside DIST_DIR
  if (resolved.startsWith(DIST_DIR + path.sep) || resolved === DIST_DIR) {
    if (serveFile(req, res, resolved, pathname)) {
      return;
    }
  }

  // SPA fallback for client-side React Router paths (/app/visapvv, /app/bitmap, etc.)
  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (serveFile(req, res, indexHtml, '/index.html')) {
    return;
  }

  res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found (build dist/ first with pnpm run build)\n');
});

server.listen(PORT, HOST, () => {
  console.log(`Payment Workbench listening on http://${HOST}:${PORT} (SQLite: ${DB_PATH})`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down cleanly...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore close errors
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
