/**
 * REMS API (System Design PDF, section 11 endpoint list, 12 RBAC, 13 validation).
 * All 7 documented use cases + proposed inquiries / installments / payments (NC-3).
 */
'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const db = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'rems-dev-secret-change-me';
// Vercel functions run on a read-only filesystem; /tmp is the only writable path.
const UPLOAD_DIR = process.env.UPLOAD_DIR
  || (process.env.VERCEL ? '/tmp/rems-uploads' : path.join(__dirname, 'uploads'));

const app = express();
app.use(express.json({ limit: '1mb' }));

/* ---------------------------------- helpers ---------------------------------- */

function err(res, status, code, message, details = []) {
  return res.status(status).json({ error: { code, message, details } });
}

const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.full_name }, JWT_SECRET, { expiresIn: '7d' });
}

function authRequired(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return err(res, 401, 'UNAUTHORIZED', 'Login required.');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return err(res, 401, 'UNAUTHORIZED', 'Session expired, please log in again.');
  }
}

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return err(res, 403, 'FORBIDDEN', 'You do not have permission for this action.');
  next();
};

async function audit(userId, action, entity, entityId) {
  await db.run('INSERT INTO audit_logs (user_id, action, entity, entity_id, created_at) VALUES (?,?,?,?,?)',
    [userId, action, entity, entityId, now()]);
}

const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isPhone = (p) => /^\d{7,15}$/.test(p);
const PROPERTY_TYPES = ['apartment', 'duplex', 'studio', 'villa']; // NC-9: interview says apartments only; list is configurable
const PROPERTY_STATUSES = ['available', 'reserved', 'sold', 'rented'];
const MAX_PRICE = 10000000000; // NC-10

function validatePropertyInput(b) {
  const d = [];
  if (!b.title || String(b.title).trim().length < 3 || String(b.title).length > 150)
    d.push({ field: 'title', message: 'Title must be 3-150 characters.' });
  if (!b.location || String(b.location).trim().length === 0 || String(b.location).length > 200)
    d.push({ field: 'location', message: 'Location is required (max 200 characters).' });
  if (!PROPERTY_TYPES.includes(b.type))
    d.push({ field: 'type', message: 'Type must be one of: ' + PROPERTY_TYPES.join(', ') });
  const price = Number(b.price);
  if (!Number.isFinite(price) || price <= 0)
    d.push({ field: 'price', message: 'Price must be a number greater than 0.' });
  else if (price > MAX_PRICE)
    d.push({ field: 'price', message: 'Price looks too large - probably a typing error.' });
  if (b.description && String(b.description).length > 2000)
    d.push({ field: 'description', message: 'Description max 2000 characters.' });
  return d;
}

/* ------------------------------------ auth ------------------------------------ */

// POST /api/auth/register - client self-registration (NC-5)
app.post('/api/auth/register', async (req, res) => {
  const { full_name, email, phone, password, national_id, address } = req.body || {};
  const details = [];
  if (!full_name || !String(full_name).trim()) details.push({ field: 'full_name', message: 'Name is required.' });
  if (!isEmail(email || '')) details.push({ field: 'email', message: 'A valid email is required.' });
  if (!isPhone(String(phone || ''))) details.push({ field: 'phone', message: 'Phone must be digits only (7-15).' });
  if (!password || String(password).length < 8) details.push({ field: 'password', message: 'Password must be at least 8 characters.' });
  if (details.length) return err(res, 400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', details);

  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return err(res, 409, 'EMAIL_TAKEN', 'This email is already registered.');

  const hash = await bcrypt.hash(String(password), 10);
  const { insertId } = await db.run(
    'INSERT INTO users (full_name, email, phone, password_hash, role, national_id, address, created_at) VALUES (?,?,?,?,?,?,?,?)',
    [String(full_name).trim(), email, String(phone), hash, 'client', national_id || null, address || null, now()]);
  const user = await db.get('SELECT id, full_name, email, phone, role, national_id, address FROM users WHERE id = ?', [insertId]);
  await audit(insertId, 'register', 'user', insertId);
  res.status(201).json({ token: sign(user), user });
});

// POST /api/auth/login (R8)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return err(res, 400, 'VALIDATION_ERROR', 'Email and password are required.');
  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user || !(await bcrypt.compare(String(password), user.password_hash)))
    return err(res, 401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
  if (!user.is_active) return err(res, 403, 'FORBIDDEN', 'This account is disabled.');
  const { password_hash, ...safe } = user;
  res.json({ token: sign(user), user: safe });
});

// POST /api/auth/logout - stateless JWT; client drops the token
app.post('/api/auth/logout', authRequired, (req, res) => res.status(204).end());

app.get('/api/auth/me', authRequired, async (req, res) => {
  const user = await db.get('SELECT id, full_name, email, phone, role, national_id, address FROM users WHERE id = ?', [req.user.id]);
  if (!user) return err(res, 404, 'NOT_FOUND', 'User not found.');
  res.json(user);
});

/* --------------------------------- properties --------------------------------- */

const PROPERTY_SELECT = `
  SELECT p.*, u.full_name AS agent_name,
    (SELECT file_path FROM property_images pi WHERE pi.property_id = p.id ORDER BY pi.sort_order, pi.id LIMIT 1) AS cover_image
  FROM properties p JOIN users u ON u.id = p.agent_id`;

// GET /api/properties - UC1 search: location, type, minPrice, maxPrice, status, page, pageSize
app.get('/api/properties', async (req, res) => {
  const { location, type, minPrice, maxPrice, status } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize) || 20));

  const where = [];
  const params = [];
  if (location) { where.push('p.location LIKE ?'); params.push(`%${String(location).trim()}%`); }
  if (type) {
    if (!PROPERTY_TYPES.includes(type)) return err(res, 400, 'VALIDATION_ERROR', 'Unknown property type.');
    where.push('p.type = ?'); params.push(type);
  }
  if (minPrice !== undefined && minPrice !== '') { where.push('p.price >= ?'); params.push(Number(minPrice) || 0); }
  if (maxPrice !== undefined && maxPrice !== '') { where.push('p.price <= ?'); params.push(Number(maxPrice) || MAX_PRICE); }
  const st = status || 'available';
  if (st !== 'all') {
    if (!PROPERTY_STATUSES.includes(st)) return err(res, 400, 'VALIDATION_ERROR', 'Unknown status.');
    where.push('p.status = ?'); params.push(st);
  }
  const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = (await db.get(`SELECT COUNT(*) AS c FROM properties p${whereSql}`, params)).c;
  const items = await db.all(
    `${PROPERTY_SELECT}${whereSql} ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize]);
  res.json({ page, pageSize, total, items: items.map(normalizeProperty) });
});

function normalizeProperty(p) {
  return { ...p, price: Number(p.price) };
}

// GET /api/properties/:id - UC1 details with media
app.get('/api/properties/:id', async (req, res) => {
  const p = await db.get(`${PROPERTY_SELECT} WHERE p.id = ?`, [req.params.id]);
  if (!p) return err(res, 404, 'NOT_FOUND', 'Property not found.');
  const images = await db.all('SELECT id, file_path, sort_order FROM property_images WHERE property_id = ? ORDER BY sort_order, id', [p.id]);
  const videos = await db.all('SELECT id, file_path FROM property_videos WHERE property_id = ?', [p.id]);
  res.json({ ...normalizeProperty(p), images, videos });
});

// POST /api/properties - UC3 register new property (agent)
app.post('/api/properties', authRequired, requireRole('agent'), async (req, res) => {
  const details = validatePropertyInput(req.body || {});
  if (details.length) return err(res, 400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', details);
  const b = req.body;
  const { insertId } = await db.run(
    'INSERT INTO properties (agent_id, title, location, type, price, description, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)',
    [req.user.id, String(b.title).trim(), String(b.location).trim(), b.type, Number(b.price), b.description || null, 'available', now(), now()]);
  await audit(req.user.id, 'create', 'property', insertId);
  res.status(201).json({ id: insertId, status: 'available', agentId: req.user.id });
});

async function ownedProperty(req, res) {
  const p = await db.get('SELECT * FROM properties WHERE id = ?', [req.params.id]);
  if (!p) { err(res, 404, 'NOT_FOUND', 'Property not found.'); return null; }
  if (p.agent_id !== req.user.id) { err(res, 403, 'FORBIDDEN', 'Only the owning agent can change this property.'); return null; }
  return p;
}

// PUT /api/properties/:id - UC4 update details/price (owner agent)
app.put('/api/properties/:id', authRequired, requireRole('agent'), async (req, res) => {
  const p = await ownedProperty(req, res);
  if (!p) return;
  const merged = { title: p.title, location: p.location, type: p.type, price: p.price, description: p.description, ...req.body };
  const details = validatePropertyInput(merged);
  if (details.length) return err(res, 400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', details);
  await db.run(
    'UPDATE properties SET title=?, location=?, type=?, price=?, description=?, updated_at=? WHERE id=?',
    [String(merged.title).trim(), String(merged.location).trim(), merged.type, Number(merged.price), merged.description || null, now(), p.id]);
  await audit(req.user.id, 'update', 'property', p.id);
  res.json(await db.get('SELECT * FROM properties WHERE id = ?', [p.id]));
});

// PATCH /api/properties/:id/status - UC4 change status (owner agent)
app.patch('/api/properties/:id/status', authRequired, requireRole('agent'), async (req, res) => {
  const p = await ownedProperty(req, res);
  if (!p) return;
  const { status } = req.body || {};
  if (!PROPERTY_STATUSES.includes(status))
    return err(res, 400, 'VALIDATION_ERROR', 'Status must be one of: ' + PROPERTY_STATUSES.join(', '));
  await db.run('UPDATE properties SET status=?, updated_at=? WHERE id=?', [status, now(), p.id]);
  await audit(req.user.id, 'status:' + status, 'property', p.id);
  res.json({ id: p.id, status });
});

/* ------------------------------- media uploads -------------------------------- */

try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch { /* read-only fs: uploads disabled */ }
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 100 * 1024 * 1024 }, // NC-10: videos up to 100 MB
});

const MAGIC = {
  jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: 'RIFF', mp4: 'ftyp',
};
function sniffKind(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.slice(0, 4).equals(Buffer.from(MAGIC.png))) return 'png';
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buf.slice(4, 8).toString('ascii') === 'ftyp') return 'mp4';
  return null;
}

function mediaRoute(kind) {
  const table = kind === 'image' ? 'property_images' : 'property_videos';
  const allowed = kind === 'image' ? ['jpg', 'png', 'webp'] : ['mp4'];
  const maxBytes = kind === 'image' ? 5 * 1024 * 1024 : 100 * 1024 * 1024;
  return [authRequired, requireRole('agent'), upload.single('file'), async (req, res) => {
    const p = await ownedProperty(req, res);
    if (!p) { if (req.file) fs.unlinkSync(req.file.path); return; }
    if (!req.file) return err(res, 400, 'VALIDATION_ERROR', 'No file uploaded.');
    if (req.file.size > maxBytes) {
      fs.unlinkSync(req.file.path);
      return err(res, 413, 'FILE_TOO_LARGE', kind === 'image' ? 'Photos must be 5 MB or less.' : 'Videos must be 100 MB or less.');
    }
    const sniffed = sniffKind(req.file.path);
    if (!sniffed || !allowed.includes(sniffed)) {
      fs.unlinkSync(req.file.path);
      return err(res, 415, 'UNSUPPORTED_FILE_TYPE', kind === 'image' ? 'Photos must be JPG, PNG or WebP.' : 'Videos must be MP4.');
    }
    const publicPath = '/uploads/' + path.basename(req.file.path);
    const { insertId } = kind === 'image'
      ? await db.run('INSERT INTO property_images (property_id, file_path, sort_order) VALUES (?,?,?)', [p.id, publicPath, 0])
      : await db.run('INSERT INTO property_videos (property_id, file_path) VALUES (?,?)', [p.id, publicPath]);
    await audit(req.user.id, 'upload:' + kind, 'property', p.id);
    res.status(201).json({ id: insertId, file_path: publicPath });
  }];
}

app.post('/api/properties/:id/images', ...mediaRoute('image'));
app.post('/api/properties/:id/videos', ...mediaRoute('video'));

// DELETE /api/properties/:id/images/:imageId - UC4
app.delete('/api/properties/:id/images/:imageId', authRequired, requireRole('agent'), async (req, res) => {
  const p = await ownedProperty(req, res);
  if (!p) return;
  const img = await db.get('SELECT * FROM property_images WHERE id = ? AND property_id = ?', [req.params.imageId, p.id]);
  if (!img) return err(res, 404, 'NOT_FOUND', 'Image not found.');
  await db.run('DELETE FROM property_images WHERE id = ?', [img.id]);
  res.status(204).end();
});

/* ------------------------------ purchase requests ----------------------------- */

// POST /api/purchase-requests - UC2 (client)
app.post('/api/purchase-requests', authRequired, requireRole('client'), async (req, res) => {
  const { propertyId, note } = req.body || {};
  if (!propertyId) return err(res, 400, 'VALIDATION_ERROR', 'propertyId is required.');
  if (note && String(note).length > 500)
    return err(res, 400, 'VALIDATION_ERROR', 'Note max 500 characters.', [{ field: 'note', message: 'Max 500 characters.' }]);
  const p = await db.get('SELECT * FROM properties WHERE id = ?', [propertyId]);
  if (!p) return err(res, 404, 'NOT_FOUND', 'Property not found.');
  if (p.status !== 'available') return err(res, 409, 'PROPERTY_UNAVAILABLE', 'This property is not available.');
  const dup = await db.get(
    "SELECT id FROM purchase_requests WHERE client_id = ? AND property_id = ? AND state = 'pending'", [req.user.id, propertyId]);
  if (dup) return err(res, 409, 'DUPLICATE_REQUEST', 'You already have an open request for this property.');
  const { insertId } = await db.run(
    'INSERT INTO purchase_requests (client_id, property_id, state, note, created_at) VALUES (?,?,?,?,?)',
    [req.user.id, propertyId, 'pending', note || null, now()]);
  await audit(req.user.id, 'create', 'purchase_request', insertId);
  res.status(201).json({ id: insertId, propertyId: Number(propertyId), clientId: req.user.id, state: 'pending', createdAt: new Date().toISOString() });
});

// GET /api/purchase-requests - UC2 (client: own) / UC5 (agent: for own properties)
app.get('/api/purchase-requests', authRequired, requireRole('client', 'agent'), async (req, res) => {
  let rows;
  const base = `
    SELECT r.*, p.title AS property_title, p.location AS property_location, p.price AS property_price, p.status AS property_status,
           c.full_name AS client_name, c.phone AS client_phone, c.email AS client_email
    FROM purchase_requests r
    JOIN properties p ON p.id = r.property_id
    JOIN users c ON c.id = r.client_id`;
  if (req.user.role === 'client') {
    rows = await db.all(`${base} WHERE r.client_id = ? ORDER BY r.created_at DESC`, [req.user.id]);
  } else {
    rows = await db.all(`${base} WHERE p.agent_id = ? ORDER BY r.created_at DESC`, [req.user.id]);
  }
  res.json(rows.map(r => ({ ...r, property_price: Number(r.property_price) })));
});

// PATCH /api/purchase-requests/:id - UC5 follow up (agent, owner of property)
// Accepting creates the transaction (NC-1 Option A). 'declined' exists only if NC-2 is confirmed.
app.patch('/api/purchase-requests/:id', authRequired, requireRole('agent'), async (req, res) => {
  const r = await db.get(`
    SELECT r.*, p.agent_id, p.price, p.status AS property_status FROM purchase_requests r
    JOIN properties p ON p.id = r.property_id WHERE r.id = ?`, [req.params.id]);
  if (!r) return err(res, 404, 'NOT_FOUND', 'Request not found.');
  if (r.agent_id !== req.user.id) return err(res, 403, 'FORBIDDEN', 'This request belongs to another agent.');
  const { state, note } = req.body || {};
  if (!['accepted', 'declined'].includes(state))
    return err(res, 400, 'VALIDATION_ERROR', "State must be 'accepted' or 'declined'.");
  if (r.state !== 'pending') return err(res, 409, 'INVALID_STATUS', 'This request was already handled.');

  await db.run('UPDATE purchase_requests SET state = ? WHERE id = ?', [state, r.id]);
  let transactionId = null;
  if (state === 'accepted') {
    // NC-1 Option A: the system creates the transaction when the agent accepts.
    const t = await db.run(
      'INSERT INTO transactions (request_id, amount, status, created_at) VALUES (?,?,?,?)',
      [r.id, r.price, 'pending', now()]);
    transactionId = t.insertId;
    await db.run("UPDATE properties SET status = 'reserved', updated_at = ? WHERE id = ?", [now(), r.property_id]);
  }
  await audit(req.user.id, 'request:' + state, 'purchase_request', r.id);
  res.json({ id: r.id, state, transactionId });
});

/* --------------------------- inquiries (proposed) ----------------------------- */

app.post('/api/inquiries', authRequired, requireRole('client'), async (req, res) => {
  const { propertyId, message } = req.body || {};
  if (!message || !String(message).trim()) return err(res, 400, 'VALIDATION_ERROR', 'Message is required.');
  const { insertId } = await db.run(
    'INSERT INTO customer_inquiries (client_id, property_id, message, state, created_at) VALUES (?,?,?,?,?)',
    [req.user.id, propertyId || null, String(message).trim(), 'open', now()]);
  res.status(201).json({ id: insertId, state: 'open' });
});

app.get('/api/inquiries', authRequired, requireRole('agent'), async (req, res) => {
  const rows = await db.all(`
    SELECT i.*, c.full_name AS client_name, c.phone AS client_phone, p.title AS property_title
    FROM customer_inquiries i JOIN users c ON c.id = i.client_id
    LEFT JOIN properties p ON p.id = i.property_id
    WHERE p.agent_id = ? OR i.property_id IS NULL
    ORDER BY i.created_at DESC`, [req.user.id]);
  res.json(rows);
});

app.get('/api/inquiries/:id', authRequired, requireRole('agent'), async (req, res) => {
  const row = await db.get(`
    SELECT i.*, c.full_name AS client_name, p.title AS property_title, p.agent_id
    FROM customer_inquiries i JOIN users c ON c.id = i.client_id
    LEFT JOIN properties p ON p.id = i.property_id WHERE i.id = ?`, [req.params.id]);
  if (!row) return err(res, 404, 'NOT_FOUND', 'Inquiry not found.');
  if (row.agent_id && row.agent_id !== req.user.id) return err(res, 403, 'FORBIDDEN', 'This inquiry belongs to another agent.');
  res.json(row);
});

app.patch('/api/inquiries/:id', authRequired, requireRole('agent'), async (req, res) => {
  const { state } = req.body || {};
  if (!['open', 'answered', 'closed'].includes(state))
    return err(res, 400, 'VALIDATION_ERROR', "State must be 'open', 'answered' or 'closed'.");
  const { changes } = await db.run('UPDATE customer_inquiries SET state = ? WHERE id = ?', [state, req.params.id]);
  if (!changes) return err(res, 404, 'NOT_FOUND', 'Inquiry not found.');
  res.json({ id: Number(req.params.id), state });
});

/* ------------------------------- transactions --------------------------------- */

// GET /api/transactions?status= - UC6 (admin)
app.get('/api/transactions', authRequired, requireRole('admin'), async (req, res) => {
  const { status } = req.query;
  const where = [];
  const params = [];
  if (status) {
    if (!['pending', 'approved', 'rejected'].includes(status))
      return err(res, 400, 'VALIDATION_ERROR', 'Unknown status.');
    where.push('t.status = ?'); params.push(status);
  }
  const rows = await db.all(`
    SELECT t.*, r.client_id, r.property_id, c.full_name AS client_name, c.national_id AS client_national_id, c.phone AS client_phone,
           p.title AS property_title, p.location AS property_location, p.price AS property_price, p.status AS property_status,
           a.full_name AS agent_name
    FROM transactions t
    JOIN purchase_requests r ON r.id = t.request_id
    JOIN users c ON c.id = r.client_id
    JOIN properties p ON p.id = r.property_id
    JOIN users a ON a.id = p.agent_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY t.created_at DESC`, params);
  res.json(rows.map(t => ({ ...t, amount: Number(t.amount), property_price: Number(t.property_price) })));
});

// GET /api/transactions/:id - UC6
app.get('/api/transactions/:id', authRequired, requireRole('admin'), async (req, res) => {
  const t = await db.get(`
    SELECT t.*, r.client_id, r.property_id, r.note AS request_note, c.full_name AS client_name, c.national_id AS client_national_id,
           c.phone AS client_phone, c.email AS client_email,
           p.title AS property_title, p.location AS property_location, p.price AS property_price, p.status AS property_status,
           a.full_name AS agent_name
    FROM transactions t
    JOIN purchase_requests r ON r.id = t.request_id
    JOIN users c ON c.id = r.client_id
    JOIN properties p ON p.id = r.property_id
    JOIN users a ON a.id = p.agent_id
    WHERE t.id = ?`, [req.params.id]);
  if (!t) return err(res, 404, 'NOT_FOUND', 'Transaction not found.');
  res.json({ ...t, amount: Number(t.amount), property_price: Number(t.property_price) });
});

// PATCH /api/transactions/:id/decision - UC6 approve/reject (admin)
app.patch('/api/transactions/:id/decision', authRequired, requireRole('admin'), async (req, res) => {
  const { decision, decision_note } = req.body || {};
  if (!['approved', 'rejected'].includes(decision))
    return err(res, 400, 'VALIDATION_ERROR', "Decision must be 'approved' or 'rejected'.");
  const t = await db.get(`
    SELECT t.*, r.property_id FROM transactions t
    JOIN purchase_requests r ON r.id = t.request_id WHERE t.id = ?`, [req.params.id]);
  if (!t) return err(res, 404, 'NOT_FOUND', 'Transaction not found.');
  if (t.status !== 'pending') return err(res, 409, 'INVALID_STATUS', 'This transaction was already decided.');

  await db.run('UPDATE transactions SET status = ?, decision_note = ?, decided_by = ?, decided_at = ? WHERE id = ?',
    [decision, decision_note || null, req.user.id, now(), t.id]);
  // Approving marks the property Sold; rejecting returns it to Available (System Design, UC6).
  await db.run('UPDATE properties SET status = ?, updated_at = ? WHERE id = ?',
    [decision === 'approved' ? 'sold' : 'available', now(), t.property_id]);
  if (decision === 'approved') {
    // Proposed (NC-3): contract + installment schedule (4 quarterly installments by default).
    const c = await db.run('INSERT INTO contracts (transaction_id, terms, contract_date) VALUES (?,?,?)',
      [t.id, 'Standard sale contract. Installment plan: 4 quarterly payments.', now().slice(0, 10)]);
    const quarter = Number(t.amount) / 4;
    for (let i = 1; i <= 4; i++) {
      const due = new Date(Date.now() + i * 91 * 86400000).toISOString().slice(0, 10);
      await db.run('INSERT INTO installments (transaction_id, due_date, amount, status) VALUES (?,?,?,?)',
        [t.id, due, quarter.toFixed(2), 'due']);
    }
  }
  await audit(req.user.id, 'transaction:' + decision, 'transaction', t.id);
  res.json({ id: t.id, status: decision, decided_at: now() });
});

/* ------------------------------ installments/payments (proposed, NC-3) -------- */

// GET /api/installments - client: own; admin: all
app.get('/api/installments', authRequired, requireRole('client', 'admin'), async (req, res) => {
  const base = `
    SELECT i.*, t.amount AS transaction_amount, p.title AS property_title, c.full_name AS client_name,
      (SELECT COALESCE(SUM(pay.amount),0) FROM payments pay WHERE pay.installment_id = i.id) AS paid_amount
    FROM installments i
    JOIN transactions t ON t.id = i.transaction_id
    JOIN purchase_requests r ON r.id = t.request_id
    JOIN properties p ON p.id = r.property_id
    JOIN users c ON c.id = r.client_id`;
  const rows = req.user.role === 'client'
    ? await db.all(`${base} WHERE r.client_id = ? ORDER BY i.due_date`, [req.user.id])
    : await db.all(`${base} ORDER BY i.due_date`, []);
  res.json(rows.map(i => ({ ...i, amount: Number(i.amount), paid_amount: Number(i.paid_amount), transaction_amount: Number(i.transaction_amount) })));
});

// POST /api/payments - record a payment, issue receipt (admin)
app.post('/api/payments', authRequired, requireRole('admin'), async (req, res) => {
  const { installmentId, amount } = req.body || {};
  const amt = Number(amount);
  if (!installmentId || !Number.isFinite(amt) || amt <= 0)
    return err(res, 400, 'VALIDATION_ERROR', 'installmentId and a positive amount are required.');
  const inst = await db.get('SELECT * FROM installments WHERE id = ?', [installmentId]);
  if (!inst) return err(res, 404, 'NOT_FOUND', 'Installment not found.');
  if (inst.status === 'paid') return err(res, 400, 'VALIDATION_ERROR', 'This installment is already paid.');
  const receipt = 'RCPT-' + Date.now();
  const { insertId } = await db.run('INSERT INTO payments (installment_id, amount, paid_at, receipt_no) VALUES (?,?,?,?)',
    [installmentId, amt, now(), receipt]);
  await db.run("UPDATE installments SET status = 'paid' WHERE id = ?", [installmentId]);
  await audit(req.user.id, 'payment', 'installment', installmentId);
  res.status(201).json({ id: insertId, receipt_no: receipt });
});

/* --------------------------------- reports (UC7) ------------------------------- */

app.get('/api/reports/properties', authRequired, requireRole('admin'), async (req, res) => {
  const byStatus = await db.all('SELECT status, COUNT(*) AS count FROM properties GROUP BY status');
  const byType = await db.all('SELECT type, COUNT(*) AS count, COALESCE(SUM(price),0) AS total_value FROM properties GROUP BY type');
  const recent = await db.all(`${PROPERTY_SELECT} ORDER BY p.created_at DESC LIMIT 10`);
  res.json({
    byStatus, byType: byType.map(t => ({ ...t, total_value: Number(t.total_value) })),
    recent: recent.map(normalizeProperty),
  });
});

app.get('/api/reports/clients', authRequired, requireRole('admin'), async (req, res) => {
  const rows = await db.all(`
    SELECT u.id, u.full_name, u.email, u.phone, u.national_id,
      (SELECT COUNT(*) FROM purchase_requests r WHERE r.client_id = u.id) AS request_count,
      (SELECT COUNT(*) FROM transactions t JOIN purchase_requests r ON r.id = t.request_id
        WHERE r.client_id = u.id AND t.status = 'approved') AS approved_count
    FROM users u WHERE u.role = 'client' ORDER BY request_count DESC`);
  res.json(rows);
});

app.get('/api/reports/payments', authRequired, requireRole('admin'), async (req, res) => {
  const monthExpr = db.usingMysql() ? "DATE_FORMAT(p.paid_at, '%Y-%m')" : "strftime('%Y-%m', p.paid_at)";
  const byMonth = await db.all(`
    SELECT ${monthExpr} AS month, COUNT(*) AS count, SUM(p.amount) AS total
    FROM payments p GROUP BY ${monthExpr} ORDER BY month DESC`);
  const recent = await db.all(`
    SELECT p.*, i.due_date, pr.title AS property_title, c.full_name AS client_name
    FROM payments p
    JOIN installments i ON i.id = p.installment_id
    JOIN transactions t ON t.id = i.transaction_id
    JOIN purchase_requests r ON r.id = t.request_id
    JOIN properties pr ON pr.id = r.property_id
    JOIN users c ON c.id = r.client_id
    ORDER BY p.paid_at DESC LIMIT 20`);
  res.json({
    byMonth: byMonth.map(m => ({ ...m, total: Number(m.total) })),
    recent: recent.map(p => ({ ...p, amount: Number(p.amount) })),
  });
});

/* ----------------------------------- misc ------------------------------------- */

app.get('/api/health', async (req, res) => {
  res.json({ ok: true, driver: db.usingMysql() ? 'mysql' : 'sqlite-demo', time: now() });
});

// Static: built client, uploaded media, SPA fallback
const DIST = path.join(__dirname, '..', 'client', 'dist');
app.use('/uploads', express.static(UPLOAD_DIR));
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

// JSON error fallback
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  if (error && error.code === 'LIMIT_FILE_SIZE')
    return err(res, 413, 'FILE_TOO_LARGE', 'File is too large.');
  console.error(error);
  err(res, 500, 'INTERNAL', 'Something went wrong.');
});

module.exports = app;
