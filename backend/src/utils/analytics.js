export function summarize(rows) {
  const income = rows.filter(x => x.type === 'income').reduce((sum, x) => sum + x.amount, 0);
  const expenses = rows.filter(x => x.type === 'expense').reduce((sum, x) => sum + x.amount, 0);
  return { income, expenses, balance: income - expenses, transactionCount: rows.length };
}
export function monthlyTrends(rows) {
  const months = new Map();
  for (const row of rows) {
    const month = row.date.slice(0, 7);
    const item = months.get(month) || { month, income: 0, expenses: 0 };
    item[row.type === 'income' ? 'income' : 'expenses'] += row.amount;
    months.set(month, item);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}
