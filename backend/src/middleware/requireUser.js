import { AppError } from '../utils/errors.js';

// Development and test fallbacks are intentionally disabled in production.
// Protected routes should otherwise use JWT authentication to populate req.user.
export function requireUser(req, _res, next) {
  if (!req.user?.id && process.env.NODE_ENV === 'development') {
    req.user = { id: 'dev-user-001' };
  }

  if (!req.user?.id && process.env.NODE_ENV === 'test') {
    const id = req.get('x-test-user-id');

    if (id) {
      req.user = { id };
    }
  }

  if (typeof req.user?.id !== 'string' || !req.user.id.trim()) {
    return next(new AppError('Authentication required', 401));
  }

  next();
}
