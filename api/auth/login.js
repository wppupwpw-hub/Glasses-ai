import { db, makeSession, setSessionCookie } from '../../lib/core.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200)
    return res.status(400).json({ error: 'بريد إلكتروني غير صالح' });

  try {
    let { data: user } = await db.from('users').select('id,email').eq('email', email).maybeSingle();
    if (!user) {
      const ins = await db.from('users').insert({ email }).select('id,email').single();
      if (ins.error) throw ins.error;
      user = ins.data;
    }
    setSessionCookie(res, makeSession(user.id));
    res.json({ ok: true, user });
  } catch (e) {
    console.error('login', e);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
}
