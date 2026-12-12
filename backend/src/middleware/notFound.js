import { AppError } from '../utils/errors.js';

// runs when no route matched the url
export function notFound(_req, _res, next) {
  next(new AppError('Route not found', 404));
}
