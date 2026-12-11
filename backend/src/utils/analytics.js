export function summarize(rows) {
  const income = rows
    .filter(transaction => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0);

  const expenses = rows
    .filter(transaction => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0);

  return {
    income,
    expenses,
    balance: income - expenses,
    transactionCount: rows.length
  };
}

export function monthlyTrends(rows) {
  const months = new Map();

  for (const transaction of rows) {
    const month = transaction.date.slice(0, 7);
    const totals = months.get(month) || { month, income: 0, expenses: 0 };

    // Group transactions by calendar month before sorting the resulting trends.
    const field = transaction.type === 'income' ? 'income' : 'expenses';
    totals[field] += transaction.amount;

    months.set(month, totals);
  }

  return [...months.values()].sort((first, second) =>
    first.month.localeCompare(second.month)
  );
}
