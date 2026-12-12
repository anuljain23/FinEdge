// Per-IP fixed-window rate limiter. Intended for a single Node process.
// A shared store is needed if the service is deployed across multiple replicas.
export function createRateLimiter({
  limit = 1000,
  windowMs = 60_000,
  now = Date.now,
  maxEntries = 10_000
} = {}) {
  const clients = new Map();

  return (req, res, next) => {
    const timestamp = now();
    const key = req.ip;
    let entry = clients.get(key);

    if (!entry || timestamp >= entry.resetAt) {
      entry = { count: 0, resetAt: timestamp + windowMs };
      clients.set(key, entry);
    }

    // Bound memory even if many distinct IPs connect.
    if (clients.size > maxEntries) {
      for (const [ip, value] of clients) {
        if (timestamp >= value.resetAt) {
          clients.delete(ip);
        }
      }
      while (clients.size > maxEntries) {
        clients.delete(clients.keys().next().value);
      }
    }

    entry.count += 1;
    const remaining = Math.max(0, limit - entry.count);
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - timestamp) / 1000));

    res.set('RateLimit-Limit', String(limit));
    res.set('RateLimit-Remaining', String(remaining));
    res.set('RateLimit-Reset', String(retryAfter));

    if (entry.count > limit) {
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: { message: 'Too many requests; try again later' } });
    }

    next();
  };
}
