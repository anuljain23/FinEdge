import { AppError } from '../utils/errors.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// checks the date is YYYY-MM-DD and is a real day (so 2026-02-30 fails)
function isValidDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return parsed.toISOString().slice(0, 10) === date;
}

export function validateTransaction(req, _res, next) {
  const { type, amount, category, date } = req.body;
  const error = new AppError('type, positive numeric amount, category and ISO date (YYYY-MM-DD) required', 400);

  if (type !== 'income' && type !== 'expense') {
    return next(error);
  }

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return next(error);
  }

  if (typeof category !== 'string' || !category.trim()) {
    return next(error);
  }

  if (!isValidDate(date)) {
    return next(error);
  }

  next();
}

export function validateRegister(req, _res, next) {
  const message = 'Valid name, email and password (8 to 72 characters) are required';

  // no body at all, or something that isn't an object
  if (!req.body || typeof req.body !== 'object') {
    return next(new AppError(message, 400));
  }

  const { name, email, password } = req.body;

  if (typeof name !== 'string' || !name.trim()) {
    return next(new AppError(message, 400));
  }

  if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return next(new AppError(message, 400));
  }

  if (typeof password !== 'string' || password.length < 8) {
    return next(new AppError(message, 400));
  }

  // bcrypt only uses the first 72 bytes, anything after that would be ignored
  if (Buffer.byteLength(password) > 72) {
    return next(new AppError(message, 400));
  }

  next();
}

export function validateLogin(req, _res, next) {
  const message = 'Email and password are required';
  const email = req.body?.email;
  const password = req.body?.password;

  if (typeof email !== 'string' || !email.trim()) {
    return next(new AppError(message, 400));
  }

  if (typeof password !== 'string' || !password) {
    return next(new AppError(message, 400));
  }

  next();
}
