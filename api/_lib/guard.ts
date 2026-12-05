// Basic abuse protection for the free AI quota:
// - only accept requests from this site (or ALLOWED_ORIGINS),
// - limit each IP to a few requests per window,
// - cap request size.
// The rate limit lives in function memory, so it is best-effort per instance;
// it stops casual abuse, not a determined attacker.

const hits = new Map<string, number[]>();

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

function originAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host && originHost === host) return true;
  const extra = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

/** Returns an error Response to send, or null when the request may proceed. */
export async function guard(
  req: Request,
  opts: { name: string; limit: number; windowMs: number; maxBytes: number },
): Promise<Response | null> {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!originAllowed(req)) return json({ error: "Forbidden" }, 403);

  const size = Number(req.headers.get("content-length") || 0);
  if (size > opts.maxBytes) return json({ error: "Request too large" }, 413);

  const key = `${opts.name}:${clientIp(req)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < opts.windowMs);
  if (recent.length >= opts.limit) {
    return json({ error: "Too many requests, please try again shortly" }, 429);
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return null;
}

/** Read a JSON body without trusting content-length. */
export async function readJson<T>(req: Request, maxBytes: number): Promise<T | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
