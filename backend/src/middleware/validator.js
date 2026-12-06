import { AppError } from '../utils/errors.js';
export function validateTransaction(req, _res, next) {
  const { type, amount, category, date } = req.body;
  if (!['income', 'expense'].includes(type) || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 ||
      typeof category !== 'string' || !category.trim() || typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ||
      new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date)
    return next(new AppError('type, positive numeric amount, category and ISO date (YYYY-MM-DD) required', 400));
  next();
}
