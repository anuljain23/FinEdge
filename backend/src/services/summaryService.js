import { listTransactions } from './transactionService.js';
import { listBudgets } from './budgetService.js';
import { getUserById } from './userService.js';
import { summarize, categoryBreakdown, monthlyTrends, round } from '../utils/analytics.js';

function appliedFilters(query) {
  const keys = ['type', 'category', 'month', 'from', 'to'];
  return Object.fromEntries(keys.filter((key) => query[key]).map((key) => [key, query[key]]));
}

// The monthly goal is treated as an expense ceiling. Savings progress uses
// income minus expenses. Both are calculated from actual transactions for
// that month, never from a different user's data.
function budgetProgress(budget, totals) {
  const remaining = round(budget.monthlyGoal - totals.expenses);
  const savings = totals.balance;

  return {
    month: budget.month,
    monthlyGoal: budget.monthlyGoal,
    savingsTarget: budget.savingsTarget,
    actualExpenses: totals.expenses,
    remainingBudget: remaining,
    overBudget: remaining < 0,
    budgetUsedPercent: budget.monthlyGoal > 0
      ? round((totals.expenses / budget.monthlyGoal) * 100)
      : null,
    actualSavings: savings,
    savingsRemaining: round(Math.max(0, budget.savingsTarget - savings)),
    savingsTargetMet: savings >= budget.savingsTarget
  };
}

// Return the user's current currency preference and budget configuration
// together with reporting data; currency is display metadata, not conversion.
async function reportContext(userId) {
  const [user, budgets] = await Promise.all([getUserById(userId), listBudgets(userId)]);
  return { currency: user.preferences.currency, budgets };
}

function monthlyBudgetReports(transactions, budgets) {
  const byMonth = new Map(budgets.map((budget) => [budget.month, budget]));
  return monthlyTrends(transactions).map((trend) => ({
    ...trend,
    budget: byMonth.has(trend.month)
      ? budgetProgress(byMonth.get(trend.month), trend)
      : null
  }));
}

export async function getSummary(userId, query = {}) {
  const [transactions, context] = await Promise.all([
    listTransactions(userId, query),
    reportContext(userId)
  ]);
  const totals = summarize(transactions);
  const trends = monthlyTrends(transactions);
  const monthBudget = query.month
    ? context.budgets.find((budget) => budget.month === query.month)
    : null;

  // Only compare a monthly budget to an unfiltered month's transactions.
  // Category/type/date filters would otherwise misrepresent spending progress.
  const fullMonth = query.month && !query.type && !query.category && !query.from && !query.to;
  return {
    filters: appliedFilters(query),
    ...totals,
    categoryBreakdown: categoryBreakdown(transactions),
    monthlyTrends: trends,
    currency: context.currency,
    budget: fullMonth && monthBudget ? budgetProgress(monthBudget, totals) : null,
    // With no filters, each configured month is compared against all its
    // transactions, including months without any recorded transactions.
    budgetOverview: Object.keys(appliedFilters(query)).length === 0
      ? context.budgets.map((budget) => {
        const monthRows = transactions.filter((row) => row.date.startsWith(budget.month));
        return budgetProgress(budget, summarize(monthRows));
      }).sort((a, b) => a.month.localeCompare(b.month))
      : []
  };
}

export async function getCategoryBreakdown(userId, query = {}) {
  const transactions = await listTransactions(userId, query);
  return categoryBreakdown(transactions);
}

export async function getMonthlyTrends(userId, query = {}) {
  const [transactions, context] = await Promise.all([
    listTransactions(userId, query),
    reportContext(userId)
  ]);
  // When filters narrow the data, budget progress must still be computed
  // from the entire month, not the filtered subset.
  const fullTransactions = await listTransactions(userId);
  const fullTotals = new Map(monthlyTrends(fullTransactions).map((trend) => [trend.month, trend]));
  const budgets = new Map(context.budgets.map((budget) => [budget.month, budget]));

  return monthlyTrends(transactions).map((trend) => ({
    ...trend,
    budget: budgets.has(trend.month)
      ? budgetProgress(
        budgets.get(trend.month),
        fullTotals.get(trend.month) ?? summarize([])
      )
      : null
  }));
}
