import { listTransactions } from './transactionService.js';
import { summarize, monthlyTrends } from '../utils/analytics.js';

export async function getSummary(userId, query = {}) {
  const rows = await listTransactions(userId, query);
  return { ...summarize(rows), monthlyTrends: monthlyTrends(rows) };
}
