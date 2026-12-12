import { AppError } from '../utils/errors.js';

// Keep the preferences contract intentionally small and explicit.
export function validatePreferences(req, _res, next) {
  const preferences = req.body;

  if (
    !preferences ||
    typeof preferences !== 'object' ||
    Array.isArray(preferences) ||
    Object.keys(preferences).length !== 1 ||
    typeof preferences.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(preferences.currency)
  ) {
    return next(new AppError('Provide a three-letter uppercase currency code (e.g. INR)', 400));
  }

  next();
}
