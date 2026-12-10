import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';

function assertUser(userId) {
  if (typeof userId !== 'string' || !userId.trim()) throw new AppError('Authentication required', 401);
}
function checkFilters(filters) {
  if (filters.type && !['income', 'expense'].includes(filters.type)) throw new AppError('Invalid type filter', 400);
  if (filters.month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month)) throw new AppError('Invalid month filter', 400);
  for (const key of ['startDate', 'endDate']) {
    const date = filters[key];
    if (date && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date))
      throw new AppError('Invalid ' + key + ' filter', 400);
  }
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) throw new AppError('startDate must not exceed endDate', 400);
}
export async function createTransaction(userId, input) {
  assertUser(userId);
  return transactionModel.update(rows => {
    const row = { id: randomUUID(), userId, type: input.type, amount: input.amount, category: input.category.trim(), date: input.date,
      note: input.note || '', createdAt: new Date().toISOString() };
    rows.push(row); return row;
  });
}
export async function listTransactions(userId, filters = {}) {
  assertUser(userId);
  checkFilters(filters);
  const rows = await transactionModel.list();
  return rows.filter(row => row.userId === userId &&
    (!filters.type || row.type === filters.type) &&
    (!filters.category || row.category === filters.category) &&
    (!filters.month || row.date.startsWith(filters.month)) &&
    (!filters.startDate || row.date >= filters.startDate) &&
    (!filters.endDate || row.date <= filters.endDate));
}
export async function getTransaction(userId, id) {
  assertUser(userId);
  const row = (await transactionModel.list()).find(row => row.id === id && row.userId === userId);
  if (!row) throw new AppError('Transaction not found', 404);
  return row;
}
export async function patchTransaction(userId, id, changes) {
  assertUser(userId);
  return transactionModel.update(rows => {
    const row = rows.find(row => row.id === id && row.userId === userId);
    if (!row) throw new AppError('Transaction not found', 404);
    Object.assign(row, changes); return row;
  });
}
export async function deleteTransaction(userId, id) {
  assertUser(userId);
  return transactionModel.update(rows => {
    const index = rows.findIndex(row => row.id === id && row.userId === userId);
    if (index < 0) throw new AppError('Transaction not found', 404);
    rows.splice(index, 1);
  });
}
