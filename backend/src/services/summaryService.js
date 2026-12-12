import { listTransactions } from './transactionService.js';
import {
  summarize,
  categoryBreakdown,
  monthlyTrends
} from '../utils/analytics.js';

function appliedFilters(query) {
  const keys = ['type', 'category', 'month', 'from', 'to'];

  return Object.fromEntries(
    keys
      .filter((key) => query[key])
      .map((key) => [key, query[key]])
  );
}

// All reports are based on the same user-scoped transaction query.
// Leave the analytics calculations to the team's existing pure helpers.
export async function getSummary(userId, query = {}) {
  const transactions = await listTransactions(userId, query);

  return {
    filters: appliedFilters(query),
    ...summarize(transactions),
    categoryBreakdown: categoryBreakdown(transactions),
    monthlyTrends: monthlyTrends(transactions)
  };
}

export async function getCategoryBreakdown(userId, query = {}) {
  const transactions = await listTransactions(userId, query);
  return categoryBreakdown(transactions);
}

export async function getMonthlyTrends(userId, query = {}) {
  const transactions = await listTransactions(userId, query);
  return monthlyTrends(transactions);
}
