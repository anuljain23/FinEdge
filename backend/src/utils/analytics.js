// Pure analytics helpers: no I/O, so they are easy to unit test and reuse.

// Round to 2 decimals to hide floating point noise (0.1 + 0.2 => 0.3).
export const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// Percentage of income kept after expenses; null when there is no income to compare against.
const savingsRate = (income, expenses) => (income > 0 ? round(((income - expenses) / income) * 100) : null);

export function summarize(rows) {
  let income = 0;
  let expenses = 0;
  for (const row of rows) {
    if (row.type === 'income') income += row.amount;
    else expenses += row.amount;
  }
  return {
    income: round(income),
    expenses: round(expenses),
    balance: round(income - expenses),
    savingsRate: savingsRate(income, expenses),
    transactionCount: rows.length
  };
}

// Totals per category, largest first. `share` is the category's percentage of all money of that type.
export function categoryBreakdown(rows) {
  const totals = { income: 0, expense: 0 };
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.type}:${row.category}`;
    const item = groups.get(key) || { category: row.category, type: row.type, total: 0, count: 0 };
    item.total += row.amount;
    item.count += 1;
    totals[row.type] += row.amount;
    groups.set(key, item);
  }
  return [...groups.values()]
    .map(item => ({ ...item, total: round(item.total), share: round((item.total / totals[item.type]) * 100) }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

// Month-by-month totals in chronological order, with the change in expenses versus the previous listed month.
export function monthlyTrends(rows) {
  const months = new Map();
  for (const row of rows) {
    const month = row.date.slice(0, 7);
    const item = months.get(month) || { month, income: 0, expenses: 0, transactionCount: 0 };
    item[row.type === 'income' ? 'income' : 'expenses'] += row.amount;
    item.transactionCount += 1;
    months.set(month, item);
  }
  const sorted = [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
  return sorted.map((item, index) => {
    const previous = sorted[index - 1];
    const expenseChange = previous && previous.expenses > 0
      ? round(((item.expenses - previous.expenses) / previous.expenses) * 100)
      : null;
    return {
      month: item.month,
      income: round(item.income),
      expenses: round(item.expenses),
      balance: round(item.income - item.expenses),
      savingsRate: savingsRate(item.income, item.expenses),
      transactionCount: item.transactionCount,
      expenseChangePercent: expenseChange
    };
  });
}
