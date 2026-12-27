import express from 'express';
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const SITE_ORIGIN = 'https://bbgame.live';
const S3_ORIGIN = 'https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com';
const S3_V_PREFIX = `${S3_ORIGIN}/v/`;
const DEFAULT_VERSION = 'd15dbc2d88aa';

const siteDir = path.join(__dirname, 'bbgame.live');
const localStaticDir = path.resolve(
  __dirname,
  'bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com',
  'v',
  DEFAULT_VERSION
);

// Load fallback rooms snapshot from the imported mirror
let roomsFallback = { rooms: [] };
try {
  const rawRooms = fs
    .readFileSync(path.join(siteDir, 'api', 'rooms.html'), 'utf8')
    .replace(/\r?\n/g, ' ');
  const parsed = JSON.parse(rawRooms);
  if (Array.isArray(parsed.rooms)) {
    roomsFallback = parsed;
  }
} catch (err) {
  console.warn('[BB20] Could not parse fallback rooms snapshot:', err.message);
}

const mimeByExt = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream',
  '.ktx2': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

const TEXT_EXTS = new Set(['.js', '.mjs', '.css', '.html', '.json', '.svg', '.txt']);

const URL_SHIM_SCRIPT =
  '<script>(function(){var U=window.URL;function W(u,b){if(arguments.length<2||b===undefined)return new U(u);if(typeof b==="string"&&b[0]==="/"&&b[1]!=="/")return new U(u,new U(b,location.origin).href);return new U(u,b)}W.prototype=U.prototype;Object.setPrototypeOf(W,U);window.URL=W})();</script>';

function isTextContentType(contentType = '') {
  return /^(?:text\/|application\/(?:javascript|json|xml|xhtml\+xml)|image\/svg\+xml)/i.test(
    contentType
  );
}

function rewriteS3Urls(text, ext = '', contentType = '') {
  let out = text.split(S3_V_PREFIX).join('/static/v/');
  const isJs =
    ext === '.js' ||
    ext === '.mjs' ||
    /javascript/i.test(contentType);
  const isHtml =
    ext === '.html' ||
    /text\/html/i.test(contentType);

  if (isJs) {
    out = out.replace(
      /(new\s+URL\([^,()]+,\s*)(["'`])\/static\/v\//g,
      '$1location.origin+$2/static/v/'
    );
  }
  if (isHtml && !out.includes('window.URL=W')) {
    out = out.replace(/<head([^>]*)>/i, `<head$1>${URL_SHIM_SCRIPT}`);
  }
  return out;
}

// Bounded in-memory LRU cache so repeated loads of JS/CSS/GLB/audio are instant
const cache = new Map();
const MAX_CACHE_BYTES = 160 * 1024 * 1024;
const MAX_ITEM_BYTES = 24 * 1024 * 1024;
let cachedBytes = 0;

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  // Refresh insertion order for LRU behavior
  cache.delete(key);
  cache.set(key, entry);
  return entry;
}

function cacheSet(key, entry) {
  if (entry.buffer.length > MAX_ITEM_BYTES) return;
  if (cache.has(key)) {
    cachedBytes -= cache.get(key).buffer.length;
    cache.delete(key);
  }
  while (cachedBytes + entry.buffer.length > MAX_CACHE_BYTES && cache.size > 0) {
    const oldestKey = cache.keys().next().value;
    cachedBytes -= cache.get(oldestKey).buffer.length;
    cache.delete(oldestKey);
  }
  cache.set(key, entry);
  cachedBytes += entry.buffer.length;
}

function safeRelPath(raw) {
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const cleaned = decoded.replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('..') || cleaned.includes('\0') || cleaned.includes('\\')) {
    return null;
  }
  return cleaned;
}

function resolveWithin(baseDir, rel) {
  const resolved = path.resolve(baseDir, rel);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

async function fetchUpstream(url, timeoutMs = 25000, extraHeaders = {}) {
  return fetch(url, {
    headers: {
      Origin: SITE_ORIGIN,
      Referer: `${SITE_ORIGIN}/`,
      ...extraHeaders,
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

function sendCachedEntry(req, res, entry, cacheTtl) {
  res.setHeader('Content-Type', entry.contentType);
  res.setHeader('Cache-Control', `public, max-age=${cacheTtl}`);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'HEAD') {
    res.setHeader('Content-Length', String(entry.buffer.length));
    return res.status(200).end();
  }
  return res.status(200).send(entry.buffer);
}

async function sendUpstreamResponse(req, res, cacheKey, upstream, ext, cacheTtl) {
  const contentType =
    mimeByExt[ext] || upstream.headers.get('content-type') || 'application/octet-stream';
  const isText = TEXT_EXTS.has(ext) || isTextContentType(contentType);

  if (upstream.status === 204 || upstream.status === 304) {
    return res.status(upstream.status).end();
  }

  const rawBuf = Buffer.from(await upstream.arrayBuffer());
  const finalBuf = isText
    ? Buffer.from(rewriteS3Urls(rawBuf.toString('utf8'), ext, contentType), 'utf8')
    : rawBuf;

  const rangeHeader = req.headers.range;
  if (upstream.status === 200 && !rangeHeader && cacheTtl > 0) {
    cacheSet(cacheKey, { buffer: finalBuf, contentType });
  }

  res.status(upstream.status);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', `public, max-age=${cacheTtl}`);
  res.setHeader('Access-Control-Allow-Origin', '*');
  const contentRange = upstream.headers.get('content-range');
  if (contentRange) res.setHeader('Content-Range', contentRange);
  const acceptRanges = upstream.headers.get('accept-ranges');
  if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

  if (req.method === 'HEAD') {
    res.setHeader('Content-Length', String(finalBuf.length));
    return res.end();
  }
  return res.send(finalBuf);
}

function sendLocalFile(req, res, filePath, ext, isText) {
  const contentType = mimeByExt[ext] || 'application/octet-stream';
  res.setHeader('Content-Type', contentType);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (isText) {
    const content = fs.readFileSync(filePath, 'utf8');
    const rewritten = rewriteS3Urls(content, ext, contentType);
    if (req.method === 'HEAD') {
      res.setHeader('Content-Length', String(Buffer.byteLength(rewritten, 'utf8')));
      return res.status(200).end();
    }
    return res.send(rewritten);
  }
  return res.sendFile(filePath);
}

async function sendProxiedAsset(req, res, cacheKey, upstreamUrl, localFallbackPath = null, cacheTtl = 86400) {
  const ext = path.extname(upstreamUrl.split('?')[0]).toLowerCase();
  const isText = TEXT_EXTS.has(ext);
  const rangeHeader = req.headers.range;

  if (!rangeHeader) {
    const cached = cacheGet(cacheKey);
    if (cached) return sendCachedEntry(req, res, cached, cacheTtl);
  }

  try {
    const upstream = await fetchUpstream(
      upstreamUrl,
      25000,
      rangeHeader ? { Range: rangeHeader } : {}
    );
    if (upstream.ok || upstream.status === 206) {
      return await sendUpstreamResponse(req, res, cacheKey, upstream, ext, cacheTtl);
    }
    if (localFallbackPath && fs.existsSync(localFallbackPath)) {
      return sendLocalFile(req, res, localFallbackPath, ext, isText);
    }
    return res.status(upstream.status).end();
  } catch (err) {
    if (localFallbackPath && fs.existsSync(localFallbackPath)) {
      return sendLocalFile(req, res, localFallbackPath, ext, isText);
    }
    console.warn('[BB20] Asset proxy failed:', upstreamUrl, err.message);
    return res.status(502).end();
  }
}

async function sendProxiedWithFallback(req, res, cacheKey, primaryUrl, fallbackUrl, cacheTtl = 86400) {
  const ext = path.extname(primaryUrl.split('?')[0]).toLowerCase();
  const rangeHeader = req.headers.range;
  const extraHeaders = rangeHeader ? { Range: rangeHeader } : {};

  if (!rangeHeader) {
    const cached = cacheGet(cacheKey);
    if (cached) return sendCachedEntry(req, res, cached, cacheTtl);
  }

  try {
    const primary = await fetchUpstream(primaryUrl, 15000, extraHeaders);
    if (primary.ok || primary.status === 206) {
      return await sendUpstreamResponse(req, res, cacheKey, primary, ext, cacheTtl);
    }
  } catch {
    // Fall through to fallbackUrl
  }

  try {
    const fallback = await fetchUpstream(fallbackUrl, 20000, extraHeaders);
    if (fallback.ok || fallback.status === 206) {
      return await sendUpstreamResponse(req, res, cacheKey, fallback, ext, cacheTtl);
    }
    return res.status(fallback.status).end();
  } catch (err) {
    console.warn('[BB20] Asset fallback failed:', fallbackUrl, err.message);
    return res.status(502).end();
  }
}

const app = express();
app.use(express.json());

// 1. Same-origin proxy for ALL versioned S3 static bundle files (JS, CSS, GLB, bakes, HDR, audio, fonts).
//    Prefers the clean upstream S3 files with local fallback, rewrites S3 URLs to /static/v/,
//    and converts relative `new URL(..., "/static/v/...")` calls to use `location.origin`.
app.get(/^\/static\/v\/([a-zA-Z0-9_-]+)\/(.+)$/, async (req, res) => {
  const version = req.params[0];
  const rel = safeRelPath(req.params[1]);
  if (!rel) return res.status(400).end();

  const upstreamUrl = `${S3_V_PREFIX}${version}/${rel}`;
  const localFallback =
    version === DEFAULT_VERSION ? resolveWithin(localStaticDir, rel) : null;
  await sendProxiedAsset(req, res, `s3:${version}:${rel}`, upstreamUrl, localFallback, 86400);
});

// 2. Site-level API endpoints (live proxy with safe offline fallbacks)
app.get('/api/rooms', async (_req, res) => {
  try {
    const upstream = await fetchUpstream(`${SITE_ORIGIN}/api/rooms`, 6000);
    if (upstream.ok) {
      return res.json(await upstream.json());
    }
  } catch {
    // Fall back to imported snapshot
  }
  res.json(roomsFallback);
});

app.get('/api/match-games', async (_req, res) => {
  try {
    const upstream = await fetchUpstream(`${SITE_ORIGIN}/api/match-games`, 5000);
    if (upstream.ok) return res.json(await upstream.json());
  } catch {
    // Fallback
  }
  res.json({
    games: ['nazar', 'bombtag', 'mitti', 'hatking', 'summit', 'stones', 'standoff', 'lightsout', 'kursi'],
  });
});

app.get('/api/cast-version', async (_req, res) => {
  try {
    const upstream = await fetchUpstream(`${SITE_ORIGIN}/api/cast-version`, 5000);
    if (upstream.ok) return res.json(await upstream.json());
  } catch {
    // Fallback
  }
  res.json({ version: 'v2' });
});

app.get('/arrival-v1.json', async (_req, res) => {
  try {
    const upstream = await fetchUpstream(`${SITE_ORIGIN}/arrival-v1.json`, 4000);
    if (upstream.ok) return res.json(await upstream.json());
  } catch {
    // Fallback
  }
  res.json({ hold: false, stamp: Math.floor(Date.now() / 1000) });
});

app.get('/api/kursi-music/*', async (req, res) => {
  const rel = safeRelPath(req.params[0] || '');
  if (!rel) return res.status(400).end();
  const upstreamUrl = `${SITE_ORIGIN}/api/kursi-music/${rel}`;
  await sendProxiedAsset(req, res, `kursi:${rel}`, upstreamUrl, null, 3600);
});

app.get('/api/social', (_req, res) => {
  // Disable Google Sign-In button on non-bbgame.live origin so GSI never errors
  res.json({ me: null, google: false });
});

app.get('/api/social/store', (_req, res) => {
  res.json({ items: [], owned: [], balance: { coins: 0, gems: 0 } });
});

app.get('/api/social/leaderboard', async (req, res) => {
  const scope = req.query.scope === 'friends' ? 'friends' : 'global';
  const page = encodeURIComponent(String(req.query.page || '1'));
  if (scope === 'global') {
    try {
      const upstream = await fetchUpstream(
        `${SITE_ORIGIN}/api/social/leaderboard?scope=global&page=${page}`,
        6000
      );
      if (upstream.ok) {
        return res.json(await upstream.json());
      }
    } catch {
      // Fallback
    }
  }
  res.json({
    rows: [],
    me: null,
    total: 0,
    page: 1,
    pages: 1,
    signIn: scope === 'friends',
  });
});

app.get('/api/social/chat-live', (_req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.write(': connected\n\n');
  const keepalive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);
  res.on('close', () => clearInterval(keepalive));
});

app.get(/^\/api\/social\/chat-/, (_req, res) => {
  res.json({ groups: [], messages: [] });
});

app.post(/^\/api\/social(\/|$)/, (_req, res) => {
  res.status(501).json({ error: 'Sign-in is only available on bbgame.live. You can play as Guest!' });
});

app.all(/^\/api\/activity\//, (_req, res) => {
  res.json({ ok: true });
});

// 3. Local site files
app.get('/mobile-viewport.js', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(siteDir, 'mobile-viewport.js'));
});

app.get('/game-manifest.json', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(siteDir, 'game-manifest.json'));
});

app.get('/house-host.json', (_req, res) => {
  res.status(404).end();
});

// 4. Assets: check local mirror first, then S3 (single fetch), then bbgame.live fallback
app.use('/assets', express.static(path.join(siteDir, 'assets')));
app.use('/assets', express.static(path.join(localStaticDir, 'assets')));
app.get(/^\/assets\/(.+)$/, async (req, res) => {
  const rel = safeRelPath(req.params[0]);
  if (!rel) return res.status(400).end();
  const s3Url = `${S3_V_PREFIX}${DEFAULT_VERSION}/assets/${rel}`;
  const siteUrl = `${SITE_ORIGIN}/assets/${rel}`;
  await sendProxiedWithFallback(req, res, `assets:${rel}`, s3Url, siteUrl, 86400);
});

// 5. Proxy site HTML sub-apps & static files from bbgame.live
async function proxySiteRoute(req, res, routePath, cacheTtl = 300) {
  const upstreamUrl = `${SITE_ORIGIN}${routePath}`;
  const ext = path.extname(routePath.split('?')[0]).toLowerCase();
  const isHtml = !ext || ext === '.html';
  const cacheKey = `site:${routePath}`;

  if (cacheTtl > 0) {
    const cached = cacheGet(cacheKey);
    if (cached) return sendCachedEntry(req, res, cached, cacheTtl);
  }

  try {
    const upstream = await fetchUpstream(upstreamUrl, 20000);
    if (!upstream.ok) {
      if (isHtml) {
        const fallbackHtml = path.join(siteDir, 'index.html');
        if (fs.existsSync(fallbackHtml)) {
          return sendLocalFile(req, res, fallbackHtml, '.html', true);
        }
      }
      return res.status(upstream.status).end();
    }
    return await sendUpstreamResponse(
      req,
      res,
      cacheKey,
      upstream,
      isHtml ? '.html' : ext,
      cacheTtl
    );
  } catch (err) {
    if (isHtml) {
      const fallbackHtml = path.join(siteDir, 'index.html');
      if (fs.existsSync(fallbackHtml)) {
        return sendLocalFile(req, res, fallbackHtml, '.html', true);
      }
    }
    console.warn('[BB20] Site proxy failed:', upstreamUrl, err.message);
    return res.status(502).end();
  }
}

app.get(['/', '/index.html'], async (req, res) => {
  await proxySiteRoute(req, res, '/', 60);
});

app.use(async (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  const ext = path.extname(req.path).toLowerCase();
  const isAsset = Boolean(ext);
  await proxySiteRoute(req, res, req.originalUrl, isAsset ? 86400 : 120);
});

// 6. Pure Node.js WebSocket tunnel for live multiplayer (/house, /house/dialogue, /ascent*, etc.)
const server = http.createServer(app);

server.on('upgrade', (req, clientSocket, head) => {
  const upstreamUrl = req.url || '/house';
  const wsKey = req.headers['sec-websocket-key'];
  if (!wsKey || typeof wsKey !== 'string') {
    clientSocket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    clientSocket.destroy();
    return;
  }

  let proxyReq = null;
  let upstreamSocket = null;
  const teardown = () => {
    if (proxyReq && !proxyReq.destroyed) proxyReq.destroy();
    if (upstreamSocket && !upstreamSocket.destroyed) upstreamSocket.destroy();
    if (!clientSocket.destroyed) clientSocket.destroy();
  };

  clientSocket.on('error', teardown);
  clientSocket.on('close', () => {
    if (upstreamSocket && !upstreamSocket.destroyed) upstreamSocket.end();
  });

  const forwardHeaders = {
    Host: 'bbgame.live',
    Origin: SITE_ORIGIN,
    Connection: 'Upgrade',
    Upgrade: req.headers.upgrade || 'websocket',
    'Sec-WebSocket-Key': wsKey,
    'Sec-WebSocket-Version': req.headers['sec-websocket-version'] || '13',
  };
  if (req.headers['sec-websocket-protocol']) {
    forwardHeaders['Sec-WebSocket-Protocol'] = req.headers['sec-websocket-protocol'];
  }
  if (req.headers['sec-websocket-extensions']) {
    forwardHeaders['Sec-WebSocket-Extensions'] = req.headers['sec-websocket-extensions'];
  }

  proxyReq = https.request({
    hostname: 'bbgame.live',
    port: 443,
    path: upstreamUrl,
    method: 'GET',
    headers: forwardHeaders,
  });

  proxyReq.setTimeout(15000, () => {
    if (!upstreamSocket) teardown();
  });

  proxyReq.on('upgrade', (proxyRes, socket, upstreamHead) => {
    upstreamSocket = socket;
    if (clientSocket.destroyed) {
      socket.destroy();
      return;
    }
    let rawResponse = `HTTP/1.1 ${proxyRes.statusCode || 101} ${proxyRes.statusMessage || 'Switching Protocols'}\r\n`;
    for (let i = 0; i < proxyRes.rawHeaders.length; i += 2) {
      rawResponse += `${proxyRes.rawHeaders[i]}: ${proxyRes.rawHeaders[i + 1]}\r\n`;
    }
    rawResponse += '\r\n';
    clientSocket.write(rawResponse);
    if (upstreamHead && upstreamHead.length > 0) clientSocket.write(upstreamHead);
    if (head && head.length > 0) upstreamSocket.write(head);

    upstreamSocket.pipe(clientSocket);
    clientSocket.pipe(upstreamSocket);

    upstreamSocket.on('error', teardown);
    upstreamSocket.on('close', () => {
      if (!clientSocket.destroyed) clientSocket.end();
    });
  });

  proxyReq.on('response', (proxyRes) => {
    if (!clientSocket.destroyed) {
      clientSocket.write(
        `HTTP/1.1 ${proxyRes.statusCode || 502} ${proxyRes.statusMessage || 'Bad Gateway'}\r\nConnection: close\r\n\r\n`
      );
      clientSocket.destroy();
    }
  });

  proxyReq.on('error', (err) => {
    console.warn('[BB20] WS proxy error:', upstreamUrl, err.message);
    teardown();
  });

  proxyReq.end();
});

server.listen(PORT, HOST, () => {
  console.log(`Bigg Boss 20 Game running on http://${HOST}:${PORT}`);
});
