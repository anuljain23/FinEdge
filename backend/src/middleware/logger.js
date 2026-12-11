// logs every request once the response is sent, e.g. "GET /users/me 200 3ms"
export function logger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const timeTaken = Date.now() - start;
    console.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${timeTaken}ms`);
  });

  next();
}
