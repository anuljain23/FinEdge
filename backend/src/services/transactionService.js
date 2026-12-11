import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';

export async function createTransaction(userId, input) {
  return transactionModel.update(rows => {
    const row = {
      id: randomUUID(),
      userId,
      type: input.type,
      amount: input.amount,
      category: input.category.trim(),
      date: input.date,
      note: input.note ?? '',
      createdAt: new Date().toISOString()
    };
    rows.push(row);
    return row;
  });
}

export async function listTransactions(userId, filters = {}) {
  const rows = await transactionModel.list();
  return rows.filter(row =>
    row.userId === userId &&
    (!filters.type || row.type === filters.type) &&
    (!filters.category || row.category === filters.category) &&
    (!filters.month || row.date.startsWith(filters.month))
  );
}

export async function getTransaction(userId, id) {
  const row = (await transactionModel.list()).find(row => row.id === id && row.userId === userId);
  if (!row) throw new AppError('Transaction not found', 404);
  return row;
}

export async function patchTransaction(userId, id, changes) {
  return transactionModel.update(rows => {
    const row = rows.find(row => row.id === id && row.userId === userId);
    if (!row) throw new AppError('Transaction not found', 404);
    Object.assign(row, changes);
    if (Object.hasOwn(changes, 'category')) row.category = changes.category.trim();
    return row;
  });
}

export async function deleteTransaction(userId, id) {
  return transactionModel.update(rows => {
    const index = rows.findIndex(row => row.id === id && row.userId === userId);
    if (index < 0) throw new AppError('Transaction not found', 404);
    rows.splice(index, 1);
  });
}
