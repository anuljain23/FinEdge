import { randomUUID } from 'node:crypto';
import { budgetModel } from '../models/budgetModel.js';
import { AppError } from '../utils/errors.js';

// The composite (userId, month) key prevents duplicate monthly budgets.
export async function createBudget(userId, input) {
  return budgetModel.update((budgets) => {
    if (budgets.some((budget) => budget.userId === userId && budget.month === input.month)) {
      throw new AppError('Budget already exists for this month', 409);
    }

    const budget = {
      id: randomUUID(),
      userId,
      month: input.month,
      monthlyGoal: input.monthlyGoal,
      savingsTarget: input.savingsTarget,
      createdAt: new Date().toISOString()
    };

    budgets.push(budget);
    return budget;
  });
}

export async function listBudgets(userId) {
  const budgets = await budgetModel.list();
  return budgets.filter((budget) => budget.userId === userId);
}

export async function getBudget(userId, month) {
  const budgets = await listBudgets(userId);
  const budget = budgets.find((item) => item.month === month);

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  return budget;
}

export async function updateBudget(userId, month, input) {
  if (input.month !== month) {
    throw new AppError('Body month must match URL month', 400);
  }

  return budgetModel.update((budgets) => {
    const budget = budgets.find((item) => item.userId === userId && item.month === month);

    if (!budget) {
      throw new AppError('Budget not found', 404);
    }

    budget.monthlyGoal = input.monthlyGoal;
    budget.savingsTarget = input.savingsTarget;
    return budget;
  });
}
