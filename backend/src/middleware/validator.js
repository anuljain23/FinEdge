import { AppError } from '../utils/errors.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Fields that clients are allowed to create or update. In particular, id and
// userId are intentionally missing: the server controls identity and ownership.
export const transactionFields = [
  'type',
  'amount',
  'category',
  'date',
  'note'
];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Check for a real calendar day rather than accepting normalized invalid dates.
function isValidDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(date + 'T00:00:00Z');

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

// Shared full-record validator used for POST and the merged PATCH view.
// Amount must be finite and positive; date must represent a real UTC day.
export function isValidTransactionData(data) {
  return (
    isObject(data) &&
    (data.type === 'income' || data.type === 'expense') &&
    typeof data.amount === 'number' &&
    Number.isFinite(data.amount) &&
    data.amount > 0 &&
    typeof data.category === 'string' &&
    data.category.trim().length > 0 &&
    isValidDate(data.date) &&
    (data.note === undefined || typeof data.note === 'string')
  );
}

// POST rejects unknown keys rather than silently accepting userId or id.
// This prevents clients from forging transaction ownership or timestamps.
export function validateTransaction(req, _res, next) {
  const data = req.body;

  if (
    !isObject(data) ||
    Object.keys(data).some((field) => !transactionFields.includes(field)) ||
    !isValidTransactionData(data)
  ) {
    return next(
      new AppError(
        'Provide type, positive numeric amount, category and ISO date (YYYY-MM-DD); note must be text',
        400
      )
    );
  }

  next();
}

export function validateRegister(req, _res, next) {
  const message = 'Valid name, email and password (8 to 72 characters) are required';

  if (!isObject(req.body)) {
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

  // bcrypt ignores bytes beyond the first 72; reject ambiguous passwords.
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
