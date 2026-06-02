import { BudgetStatus } from '../../database/budgets.service';

export function budgetAlert(status: BudgetStatus) {
  if (status.exceeded) return 'Exceeded';
  if (status.percentUsed >= 80) return 'Near limit';
  return 'On track';
}
