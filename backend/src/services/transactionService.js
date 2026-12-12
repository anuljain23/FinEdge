import { randomUUID } from 'node:crypto';
import { transactionModel } from '../models/transactionModel.js';
import { AppError } from '../utils/errors.js';

// Older records without a userId are deliberately hidden. Ownership cannot
// safely be inferred for transactions created before authenticated sessions.
function belongsToUser(transaction, userId) {
  return transaction.userId === userId;
}

function matchesFilters(transaction, filters) {
  const category = filters.category?.trim().toLowerCase();

  return (
    (!filters.type || transaction.type === filters.type) &&
    (!category || transaction.category.toLowerCase() === category) &&
    (!filters.month || transaction.date.startsWith(filters.month)) &&
    (!filters.from || transaction.date >= filters.from) &&
    (!filters.to || transaction.date <= filters.to)
  );
}

function findOwnedTransaction(rows, userId, id) {
  const transaction = rows.find(
    (row) => row.id === id && belongsToUser(row, userId)
  );

  // Return the same 404 for unknown IDs and IDs owned by somebody else.
  if (!transaction) {
    throw new AppError('Transaction not found', 404);
  }

  return transaction;
}

export async function createTransaction(userId, input) {
  return transactionModel.update((rows) => {
    // Whitelist data fields; never accept id, userId or createdAt from clients.
    const transaction = {
      id: randomUUID(),
      userId,
      type: input.type,
      amount: input.amount,
      category: input.category.trim(),
      date: input.date,
      note: input.note ?? '',
      createdAt: new Date().toISOString()
    };

    rows.push(transaction);
    return transaction;
  });
}

export async function listTransactions(userId, filters = {}) {
  const rows = await transactionModel.list();

  return rows.filter(
    (transaction) =>
      belongsToUser(transaction, userId) &&
      matchesFilters(transaction, filters)
  );
}

export async function getTransaction(userId, id) {
  const rows = await transactionModel.list();
  return findOwnedTransaction(rows, userId, id);
}

export async function patchTransaction(userId, id, changes) {
  return transactionModel.update((rows) => {
    // Repeat the ownership check inside the write lock to prevent cross-user
    // modifications even when a request was validated earlier.
    const transaction = findOwnedTransaction(rows, userId, id);

    Object.assign(transaction, changes);
    return transaction;
  });
}

export async function deleteTransaction(userId, id) {
  return transactionModel.update((rows) => {
    const index = rows.findIndex(
      (row) => row.id === id && belongsToUser(row, userId)
    );

    if (index === -1) {
      throw new AppError('Transaction not found', 404);
    }

    rows.splice(index, 1);
  });
}
