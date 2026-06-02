import { CategoryTotal, MonthlySummary } from '../../database/transactions.service';

export function savingsRate(summary: MonthlySummary) {
  if (summary.income <= 0) return 0;
  return Math.max(0, ((summary.income - summary.expenses) / summary.income) * 100);
}

export function topCategory(totals: CategoryTotal[]) {
  return totals.length > 0 ? totals[0] : null;
}

export function categoryShare(total: CategoryTotal, totals: CategoryTotal[]) {
  const expenses = totals.reduce((sum, item) => sum + item.amount, 0);
  return expenses > 0 ? (total.amount / expenses) * 100 : 0;
}
