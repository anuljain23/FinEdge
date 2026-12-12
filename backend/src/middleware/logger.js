// logs every request once the response is sent,
// e.g. "[2026-12-11T14:42:09.211Z] GET /users/me 200 3ms"
export function logger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const time = new Date().toISOString();
    const timeTaken = Date.now() - start;
    console.info(`[${time}] ${req.method} ${req.originalUrl} ${res.statusCode} ${timeTaken}ms`);
  });

  next();
}
