import { AppError } from '../utils/errors.js';

const fields = ['month', 'monthlyGoal', 'savingsTarget'];

// Budget amounts are non-negative, finite numbers. Each user can define one
// budget per calendar month; clients cannot supply an owner or record ID.
export function validateBudget(req, _res, next) {
  const data = req.body;

  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    Object.keys(data).some((key) => !fields.includes(key)) ||
    typeof data.month !== 'string' ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(data.month) ||
    !Number.isInteger(Number(data.month.slice(0, 4))) ||
    ![data.monthlyGoal, data.savingsTarget].every(
      (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0
    )
  ) {
    return next(new AppError('Provide month (YYYY-MM), non-negative monthlyGoal and savingsTarget', 400));
  }

  next();
}

export function validateBudgetMonth(req, _res, next) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(req.params.month)) {
    return next(new AppError('Month must use YYYY-MM', 400));
  }

  next();
}
