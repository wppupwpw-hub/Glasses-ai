import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const SESSION_DAYS = 30;
const hmac = (s) => crypto.createHmac('sha256', process.env.APP_SECRET).update(s);

export function safeEqual(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---------- الجلسة (كوكي موقّع) ----------
export function makeSession(uid) {
  const p = Buffer.from(JSON.stringify({ uid, exp: Date.now() + SESSION_DAYS * 864e5 })).toString('base64url');
  return `${p}.${hmac(p).digest('base64url')}`;
}

export function readSession(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)sid=([^;]+)/);
  if (!m) return null;
  const [p, sig] = m[1].split('.');
  if (!p || !sig || !safeEqual(hmac(p).digest('base64url'), sig)) return null;
  try {
    const d = JSON.parse(Buffer.from(p, 'base64url').toString());
    return d.exp > Date.now() ? d.uid : null;
  } catch { return null; }
}

export function setSessionCookie(res, value, maxAge = SESSION_DAYS * 86400) {
  res.setHeader('Set-Cookie', `sid=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`);
}

export function requireUser(req, res) {
  const uid = readSession(req);
  if (!uid) res.status(401).json({ error: 'سجّل الدخول أولًا' });
  return uid;
}

// ---------- CRUD عام لجداول المستخدم ----------
const clean = (v) => (typeof v === 'string' ? v.trim().slice(0, 200) : v);

export function crud(table, fields, required) {
  return async (req, res) => {
    const uid = requireUser(req, res);
    if (!uid) return;
    try {
      if (req.method === 'GET') {
        const { data, error } = await db.from(table).select('*').eq('user_id', uid)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return res.json(data);
      }
      if (req.method === 'POST') {
        const row = { user_id: uid };
        for (const f of fields) if (req.body?.[f] !== undefined) row[f] = clean(req.body[f]);
        for (const f of required) {
          if (!row[f]) return res.status(400).json({ error: `الحقل مطلوب: ${f}` });
        }
        const { data, error } = await db.from(table).insert(row).select().single();
        if (error) throw error;
        return res.status(201).json(data);
      }
      if (req.method === 'DELETE') {
        const { error } = await db.from(table).delete().eq('id', req.query.id).eq('user_id', uid);
        if (error) throw error;
        return res.json({ ok: true });
      }
      res.status(405).json({ error: 'طريقة غير مدعومة' });
    } catch (e) {
      console.error(table, e);
      res.status(500).json({ error: 'خطأ في الخادم' });
    }
  };
}
