import { setSessionCookie } from '../../lib/core.js';

export default function handler(req, res) {
  setSessionCookie(res, '', 0);
  res.json({ ok: true });
}
