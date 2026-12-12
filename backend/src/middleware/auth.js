import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

// checks "Authorization: Bearer <token>" and puts the user id on req.user
export function authenticate(req, _res, next) {
  const header = req.get('authorization');
  if (!header) {
    return next(new AppError('Authentication required', 401));
  }

  // split on any amount of spaces, so "Bearer   abc" still works
  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return next(new AppError('Authentication required', 401));
  }

  let payload;
  try {
    // only accept HS256, so a token with "alg: none" can't sneak through
    payload = jwt.verify(parts[1], config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }

  // our tokens always carry the user id in "sub", without it the token is no use
  if (typeof payload.sub !== 'string' || !payload.sub) {
    return next(new AppError('Invalid or expired token', 401));
  }

  req.user = { id: payload.sub };
  next();
}
