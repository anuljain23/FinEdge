import { AppError } from '../utils/errors.js';

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

// Validates the optional query filters shared by GET /transactions and the /summary reports:
// type, category, month (YYYY-MM), from and to (YYYY-MM-DD, inclusive).
export function validateFilters(req, _res, next) {
  const { type, category, month, from, to } = req.query;
  const values = [type, category, month, from, to];
  if (values.some(value => value !== undefined && typeof value !== 'string'))
    return next(new AppError('Each filter may be given only once', 400));
  if (type && !['income', 'expense'].includes(type))
    return next(new AppError('type must be income or expense', 400));
  if (category !== undefined && !category.trim())
    return next(new AppError('category must not be empty', 400));
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
    return next(new AppError('month must use the format YYYY-MM', 400));
  if ((from && !isDate(from)) || (to && !isDate(to)))
    return next(new AppError('from and to must be valid dates in the format YYYY-MM-DD', 400));
  if (from && to && from > to)
    return next(new AppError('from must not be after to', 400));
  next();
}
