import { listTransactions } from './transactionService.js';
import { summarize, categoryBreakdown, monthlyTrends } from '../utils/analytics.js';


function appliedFilters(query) {
  const keys = ['type', 'category', 'month', 'from', 'to'];
  return Object.fromEntries(keys.filter(key => query[key]).map(key => [key, query[key]]));
}

export async function getSummary(query = {}) {
  const rows = await listTransactions(query);
  return {
    filters: appliedFilters(query),
    ...summarize(rows),
    categoryBreakdown: categoryBreakdown(rows),
    monthlyTrends: monthlyTrends(rows)
  };
}

export async function getCategoryBreakdown(query = {}) {
  return categoryBreakdown(await listTransactions(query));
}

export async function getMonthlyTrends(query = {}) {
  return monthlyTrends(await listTransactions(query));
}
