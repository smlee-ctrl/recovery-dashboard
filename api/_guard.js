// Shared request guards for the coach and pose functions. Files starting with "_" are not deployed as routes.
// - signedInUser: checks the Supabase session token, so only signed-in users can spend the Anthropic key.
// - rateLimit: per-user sliding window held in this function instance's memory.
// - sameOrigin: rejects browser requests sent from another site.
// - isDate: YYYY-MM-DD only.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://cctgvvflvdlgofcytzld.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || "sb_publishable_tU7N3kRw4urjwHLXDi8rMw_tATZWiJC";

export async function signedInUser(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token || token.length > 4096) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}

const hits = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now(), from = now - windowMs;
  const list = (hits.get(key) || []).filter((t) => t > from);
  if (list.length >= max) { hits.set(key, list); return false; }
  list.push(now);
  hits.set(key, list);
  return true;
}

export function sameOrigin(req) {
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  if (!origin) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

export function isDate(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function securityHeaders(res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
}
