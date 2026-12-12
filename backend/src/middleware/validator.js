import { AppError } from '../utils/errors.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

const transactionFields = ['type', 'amount', 'category', 'date', 'note'];
const serverManagedFields = ['id', 'userId', 'createdAt'];
const filterFields = ['type', 'category', 'month'];

function isValidDate(date) {
  if (typeof date !== 'string' || !isoDatePattern.test(date)) {
    return false;
  }

  // Reject calendar-invalid dates such as February 30, not just bad formats.
  const parsed = new Date(`${date}T00:00:00Z`);

  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
}

export function validateTransaction(req, _res, next) {
  const body = req.body;
  const error = new AppError(
    'type, positive numeric amount, category and ISO date (YYYY-MM-DD) required',
    400
  );

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(error);
  }

  const { type, amount, category, date, note } = body;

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

  if (note !== undefined && typeof note !== 'string') {
    return next(error);
  }

  // PATCH validates a merged stored record, which includes server-managed fields.
  const permittedFields = [...transactionFields, ...serverManagedFields];
  const hasUnknownField = Object.keys(body).some(field => !permittedFields.includes(field));

  if (hasUnknownField) {
    return next(error);
  }

  // On creation, clients cannot choose the ID, owner or creation timestamp.
  const hasClientManagedIdentity =
    req.method === 'POST' &&
    serverManagedFields.some(field => Object.hasOwn(body, field));

  if (hasClientManagedIdentity) {
    return next(error);
  }

  next();
}

export function validateTransactionFilters(req, _res, next) {
  const { type, category, month } = req.query;

  const hasUnknownFilter = Object.keys(req.query).some(
    field => !filterFields.includes(field)
  );
  const invalidType = type !== undefined && type !== 'income' && type !== 'expense';
  const invalidCategory =
    category !== undefined &&
    (typeof category !== 'string' || !category.trim());
  const invalidMonth =
    month !== undefined &&
    (typeof month !== 'string' || !monthPattern.test(month));

  if (hasUnknownFilter || invalidType || invalidCategory || invalidMonth) {
    return next(new AppError('Invalid transaction filters', 400));
  }

  next();
}

// Existing registration and login validation stays compatible with userRoutes.
export function validateRegister(req, _res, next) {
  const message = 'Valid name, email and password (8 to 72 characters) are required';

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

  if (typeof req.body?.email !== 'string' || !req.body.email.trim()) {
    return next(new AppError(message, 400));
  }

  if (typeof req.body?.password !== 'string' || !req.body.password) {
    return next(new AppError(message, 400));
  }

  next();
}
