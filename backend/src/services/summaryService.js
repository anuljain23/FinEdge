import { listTransactions } from './transactionService.js';
import { summarize, monthlyTrends } from '../utils/analytics.js';
export async function getSummary(query = {}) {
  const rows = await listTransactions(query);
  return { ...summarize(rows), monthlyTrends: monthlyTrends(rows) };
}
