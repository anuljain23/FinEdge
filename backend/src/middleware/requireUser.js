import { AppError } from '../utils/errors.js';

// Contract for the future JWT middleware: verify token, then set req.user = { id }.
// Never use request-supplied user IDs outside explicitly isolated development/test modes.
export function requireUser(req, _res, next) {
  if (!req.user?.id && process.env.NODE_ENV === 'development') {
    req.user = { id: 'dev-user-001' };
  }
  if (!req.user?.id && process.env.NODE_ENV === 'test') {
    const id = req.get('x-test-user-id');
    if (id) req.user = { id };
  }
  if (typeof req.user?.id !== 'string' || !req.user.id.trim()) {
    return next(new AppError('Authentication required', 401));
  }
  next();
}
