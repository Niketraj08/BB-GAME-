import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const siteDir = path.join(__dirname, 'bbgame.live');
const staticDir = path.join(
  __dirname,
  'bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com',
  'v',
  'd15dbc2d88aa'
);

// Load initial rooms snapshot from the imported mirror (sanitize wrapped lines inside JSON)
let roomsSnapshot = { rooms: [] };
try {
  const rawRooms = fs
    .readFileSync(path.join(siteDir, 'api', 'rooms.html'), 'utf8')
    .replace(/\r?\n/g, ' ');
  const parsed = JSON.parse(rawRooms);
  if (Array.isArray(parsed.rooms)) {
    roomsSnapshot = parsed;
  }
} catch (err) {
  console.warn('[BB20] Could not parse rooms snapshot:', err.message);
}

const app = express();
app.use(express.json());

// Static bundle assets (repaired JS, CSS, fonts, title art, cast art)
app.use('/static/v/d15dbc2d88aa', express.static(staticDir));

// Site-level static files (mobile-viewport.js, game-manifest.json, assets)
app.use(
  '/assets',
  express.static(path.join(siteDir, 'assets')),
  express.static(path.join(staticDir, 'assets'))
);
app.get('/mobile-viewport.js', (_req, res) => {
  res.sendFile(path.join(siteDir, 'mobile-viewport.js'));
});
app.get('/game-manifest.json', (_req, res) => {
  res.sendFile(path.join(siteDir, 'game-manifest.json'));
});
app.get('/arrival-v1.json', (_req, res) => {
  res.json({ hold: false, stamp: Math.floor(Date.now() / 1000) });
});

// Stubbed API routes matching the client bundle expectations
app.get('/api/rooms', (_req, res) => {
  res.json(roomsSnapshot);
});

app.get('/api/social', (_req, res) => {
  res.json({ me: null, google: false });
});

app.get('/api/social/leaderboard', (req, res) => {
  const scope = req.query.scope === 'friends' ? 'friends' : 'global';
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
  res.status(501).json({ error: 'Online player service is unavailable in this local snapshot.' });
});

app.get('/api/match-games', (_req, res) => {
  res.json({});
});

app.all(/^\/api\/activity\//, (_req, res) => {
  res.json({ ok: true });
});

// Serve main HTML for root and client routes
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (req.path.endsWith('.js') || req.path.endsWith('.css') || req.path.endsWith('.png') || req.path.endsWith('.webp') || req.path.endsWith('.jpg') || req.path.endsWith('.woff2')) {
    return res.status(404).end();
  }
  res.sendFile(path.join(siteDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Bigg Boss 20 Game running on http://${HOST}:${PORT}`);
});
