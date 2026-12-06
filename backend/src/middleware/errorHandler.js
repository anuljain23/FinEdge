import { AppError } from '../utils/errors.js';
export function errorHandler(error, _req, res, _next) {
  const status = error instanceof AppError ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: { message: status === 500 ? 'Internal server error' : error.message } });
}
