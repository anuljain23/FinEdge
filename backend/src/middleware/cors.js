// Restrict browser cross-origin access to explicitly configured origins.
// CORS is a browser policy; authentication remains mandatory for private APIs.
export function createCors({ origins = [] } = {}) {
  const allowed = new Set(origins.map((origin) => origin.trim()).filter(Boolean));

  return (req, res, next) => {
    const origin = req.get('origin');

    if (!origin) {
      return next();
    }

    if (allowed.has(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.set('Access-Control-Max-Age', '600');
    }

    // Disallowed preflight requests cannot proceed to API handlers.
    if (req.method === 'OPTIONS') {
      return res.status(allowed.has(origin) ? 204 : 403).end();
    }

    next();
  };
}
