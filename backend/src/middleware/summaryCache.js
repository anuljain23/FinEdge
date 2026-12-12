// A user-scoped, query-aware TTL cache for GET /summary.
// Never cache responses before JWT authentication and query validation.
export function createSummaryCache({ ttlMs = 30_000, now = Date.now, maxEntries = 500 } = {}) {
  const entries = new Map();

  function keyFor(req) {
    const query = Object.entries(req.query)
      .sort(([left], [right]) => left.localeCompare(right));
    return JSON.stringify([req.user.id, query]);
  }

  function invalidateUser(userId) {
    for (const [key, entry] of entries) {
      if (entry.userId === userId) {
        entries.delete(key);
      }
    }
  }

  function cache(req, res, next) {
    if (ttlMs <= 0) {
      res.set('X-Cache', 'BYPASS');
      return next();
    }

    const key = keyFor(req);
    const entry = entries.get(key);

    if (entry && now() < entry.expiresAt) {
      res.set('X-Cache', 'HIT');
      return res.json(entry.body);
    }

    entries.delete(key);
    res.set('X-Cache', 'MISS');

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) {
        // Keep the cache bounded and evict oldest entries first.
        if (entries.size >= maxEntries) {
          entries.delete(entries.keys().next().value);
        }
        entries.set(key, { userId: req.user.id, body, expiresAt: now() + ttlMs });
      }
      return originalJson(body);
    };

    next();
  }

  // Run after authentication on all routes that mutate report inputs.
  function invalidateOnWrite(req, res, next) {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
      res.once('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 300 && req.user?.id) {
          invalidateUser(req.user.id);
        }
      });
    }

    next();
  }

  return { cache, invalidateOnWrite, invalidateUser };
}
