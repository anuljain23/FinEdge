import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

// checks "Authorization: Bearer <token>" and puts the user id on req.user
export function authenticate(req, _res, next) {
  const header = req.get('authorization');
  if (!header) {
    return next(new AppError('Authentication required', 401));
  }

  const [scheme, token] = header.split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    // only accept HS256, so a token with "alg: none" can't sneak through
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub };
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
}
