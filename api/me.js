import { db, requireUser } from '../lib/core.js';

export default async function handler(req, res) {
  const uid = requireUser(req, res);
  if (!uid) return;
  const { data } = await db.from('users').select('id,email').eq('id', uid).maybeSingle();
  if (!data) return res.status(401).json({ error: 'سجّل الدخول أولًا' });
  res.json(data);
}
