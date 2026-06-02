import { Budget, BudgetInput } from '../utils/categories';
import { currentMonth } from '../utils/format';
import { getCategoryTotals } from './transactions.service';
import { createId, db, initializeDatabase } from './sqlite';

type BudgetRow = {
  id: string;
  category: Budget['category'];
  limit_amount: number;
  month: string;
  created_at: string;
  updated_at: string;
};

export type BudgetStatus = Budget & {
  spent: number;
  remaining: number;
  percentUsed: number;
  exceeded: boolean;
};

function mapRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    category: row.category,
    limitAmount: row.limit_amount,
    month: row.month,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listBudgets(month = currentMonth()) {
  await initializeDatabase();
  const rows = await db.getAllAsync<BudgetRow>(
    'SELECT * FROM budgets WHERE month = ? ORDER BY category ASC',
    [month],
  );
  return rows.map(mapRow);
}

export async function upsertBudget(input: BudgetInput) {
  await initializeDatabase();
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<{ id: string; created_at: string }>(
    'SELECT id, created_at FROM budgets WHERE category = ? AND month = ?',
    [input.category, input.month],
  );

  const budget: Budget = {
    ...input,
    id: existing?.id ?? createId('budget'),
    createdAt: existing?.created_at ?? now,
    updatedAt: now,
  };

  await db.runAsync(
    `INSERT INTO budgets (id, category, limit_amount, month, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(category, month)
      DO UPDATE SET limit_amount = excluded.limit_amount, updated_at = excluded.updated_at`,
    [budget.id, budget.category, budget.limitAmount, budget.month, budget.createdAt, budget.updatedAt],
  );

  return budget;
}

export async function deleteBudget(id: string) {
  await initializeDatabase();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
}

export async function getBudgetStatuses(month = currentMonth()): Promise<BudgetStatus[]> {
  const [budgets, totals] = await Promise.all([listBudgets(month), getCategoryTotals(month)]);
  const spentByCategory = new Map(totals.map((total) => [total.category, total.amount]));

  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.category) ?? 0;
    const percentUsed = budget.limitAmount > 0 ? (spent / budget.limitAmount) * 100 : 0;
    return {
      ...budget,
      spent,
      remaining: budget.limitAmount - spent,
      percentUsed,
      exceeded: spent > budget.limitAmount,
    };
  });
}
