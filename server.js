const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const app = express();
const PORT = process.env.PORT || 3000;

// Team members read the saved enquiries with a token set in ADMIN_TOKEN.
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

function isAdminRequest(req) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!ADMIN_TOKEN || !token) return false;
  const expected = Buffer.from(ADMIN_TOKEN);
  const received = Buffer.from(token);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

// Enquiries, supplier requests and shop orders are appended to a JSON lines file
// so nothing is lost when a customer never finishes the WhatsApp hand-off.
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data', 'enquiries');
const enquiryFile = path.join(dataDir, 'enquiries.jsonl');
fs.mkdirSync(dataDir, { recursive: true });

// Prefer the production build; fall back to source files for local dev.
const publicDir = path.join(__dirname, 'public');
const distDir = path.join(__dirname, 'dist');
const hasBuild = fs.existsSync(path.join(distDir, 'index.html'));
const siteDir = hasBuild ? distDir : __dirname;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '32kb' }));

// Malformed or oversized payloads get a short JSON reply instead of a HTML stack trace.
app.use(function (error, req, res, next) {
  if (error && (error.type === 'entity.parse.failed' || error.type === 'entity.too.large')) {
    return res.status(400).json({ ok: false, error: 'Invalid request body' });
  }
  next(error);
});

const ENQUIRY_TYPES = new Set(['contact', 'supplier', 'order']);
const FIELD_LIMITS = { name: 120, email: 160, phone: 40, subject: 160, details: 2000, message: 3000, source: 300 };
const recentPosts = new Map();

function cleanField(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

function isRateLimited(ip) {
  const now = Date.now();
  const windowStart = now - 60 * 1000;
  const stamps = (recentPosts.get(ip) || []).filter(function (stamp) { return stamp > windowStart; });
  stamps.push(now);
  recentPosts.set(ip, stamps);
  if (recentPosts.size > 5000) recentPosts.clear();
  return stamps.length > 6;
}

app.post('/api/enquiries', function (req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, error: 'Invalid request body' });
  }

  const type = ENQUIRY_TYPES.has(body.type) ? body.type : 'contact';
  const record = { id: 'ENQ-' + Date.now().toString(36).toUpperCase(), type: type, receivedAt: new Date().toISOString() };
  Object.keys(FIELD_LIMITS).forEach(function (field) {
    record[field] = cleanField(body[field], FIELD_LIMITS[field]);
  });

  if (!record.name && !record.phone && !record.email) {
    return res.status(400).json({ ok: false, error: 'Missing contact details' });
  }

  if (isRateLimited(req.ip)) {
    return res.status(429).json({ ok: false, error: 'Too many requests' });
  }

  fs.appendFile(enquiryFile, JSON.stringify(record) + '\n', function (error) {
    if (error) {
      console.error('Could not save enquiry:', error.message);
      return res.status(500).json({ ok: false, error: 'Could not save enquiry' });
    }
    res.status(201).json({ ok: true, id: record.id });
  });
});

// Team view of saved enquiries, newest first.
app.get('/api/enquiries', function (req, res) {
  if (!ADMIN_TOKEN) {
    return res.status(503).json({ ok: false, error: 'Enquiry list is disabled. Set ADMIN_TOKEN to enable it.' });
  }
  if (!isAdminRequest(req)) {
    return res.status(401).json({ ok: false, error: 'Not authorised' });
  }

  fs.readFile(enquiryFile, 'utf8', function (error, contents) {
    if (error && error.code !== 'ENOENT') {
      return res.status(500).json({ ok: false, error: 'Could not read enquiries' });
    }
    const enquiries = String(contents || '')
      .split('\n')
      .filter(Boolean)
      .map(function (line) {
        try { return JSON.parse(line); } catch (parseError) { return null; }
      })
      .filter(Boolean)
      .reverse()
      .slice(0, 500);
    res.json({ ok: true, count: enquiries.length, enquiries: enquiries });
  });
});

// Every page is served fresh so a new build reaches visitors immediately.
app.use(function (req, res, next) {
  if (req.method === 'GET') res.setHeader('Cache-Control', 'no-cache');
  next();
});

// Unhashed brand assets (favicon, logo, social card)
app.use(express.static(publicDir));

// Hashed build assets can be cached for a long time; HTML must always revalidate.
app.use(express.static(siteDir, {
  index: 'index.html',
  maxAge: hasBuild ? '1y' : 0,
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-DAMGO-Forms', 'enabled');
    } else if (hasBuild && filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

// Single-page fallback for section links, without masking missing files
app.get('*', (req, res, next) => {
  if (path.extname(req.path)) return next();
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-DAMGO-Forms', 'enabled');
  res.sendFile(path.join(siteDir, 'index.html'));
});

app.use((req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

app.listen(PORT, () => {
  const mode = hasBuild ? 'production build from dist/' : 'source files';
  console.log(`Server running at http://localhost:${PORT} (${mode})`);
  console.log(`Enquiries are saved to ${enquiryFile}`);
});
