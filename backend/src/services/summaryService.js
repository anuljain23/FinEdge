import { listTransactions } from './transactionService.js';
import { summarize, monthlyTrends } from '../utils/analytics.js';

export async function getSummary(userId, query = {}) {
  // Reuse the user-scoped listing logic so totals cannot include other accounts.
  const transactions = await listTransactions(userId, query);

  return {
    ...summarize(transactions),
    monthlyTrends: monthlyTrends(transactions)
  };
}
