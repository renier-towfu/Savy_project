import { db, createId, initializeDatabase } from './sqlite';
import { Transaction, TransactionInput } from '../utils/categories';
import { currentMonth } from '../utils/format';

type TransactionRow = {
  id: string;
  type: Transaction['type'];
  amount: number;
  category: Transaction['category'];
  description: string;
  date: string;
  created_at: string;
  updated_at: string;
};

export type MonthlySummary = {
  month: string;
  income: number;
  expenses: number;
  balance: number;
  transactionCount: number;
};

export type CategoryTotal = {
  category: Transaction['category'];
  amount: number;
};

function mapRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    category: row.category,
    description: row.description,
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTransactions() {
  await initializeDatabase();
  const rows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions ORDER BY date DESC, created_at DESC',
  );
  return rows.map(mapRow);
}

export async function getTransaction(id: string) {
  await initializeDatabase();
  const row = await db.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ?',
    [id],
  );
  return row ? mapRow(row) : null;
}

export async function addTransaction(input: TransactionInput) {
  await initializeDatabase();
  const now = new Date().toISOString();
  const transaction: Transaction = {
    ...input,
    id: createId('tx'),
    createdAt: now,
    updatedAt: now,
  };

  await db.runAsync(
    `INSERT INTO transactions
      (id, type, amount, category, description, date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      transaction.id,
      transaction.type,
      transaction.amount,
      transaction.category,
      transaction.description.trim(),
      transaction.date,
      transaction.createdAt,
      transaction.updatedAt,
    ],
  );

  return transaction;
}

export async function updateTransaction(id: string, input: TransactionInput) {
  await initializeDatabase();
  const updatedAt = new Date().toISOString();

  await db.runAsync(
    `UPDATE transactions
      SET type = ?, amount = ?, category = ?, description = ?, date = ?, updated_at = ?
      WHERE id = ?`,
    [
      input.type,
      input.amount,
      input.category,
      input.description.trim(),
      input.date,
      updatedAt,
      id,
    ],
  );

  return getTransaction(id);
}

export async function deleteTransaction(id: string) {
  await initializeDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function getMonthlySummary(month = currentMonth()): Promise<MonthlySummary> {
  await initializeDatabase();
  const rows = await db.getAllAsync<{ type: Transaction['type']; total: number; count: number }>(
    `SELECT type, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
      FROM transactions
      WHERE substr(date, 1, 7) = ?
      GROUP BY type`,
    [month],
  );

  const income = rows.find((row) => row.type === 'income')?.total ?? 0;
  const expenses = rows.find((row) => row.type === 'expense')?.total ?? 0;
  const transactionCount = rows.reduce((sum, row) => sum + row.count, 0);

  return {
    month,
    income,
    expenses,
    balance: income - expenses,
    transactionCount,
  };
}

export async function getCategoryTotals(month = currentMonth()): Promise<CategoryTotal[]> {
  await initializeDatabase();
  const rows = await db.getAllAsync<CategoryTotal>(
    `SELECT category, COALESCE(SUM(amount), 0) as amount
      FROM transactions
      WHERE type = 'expense' AND substr(date, 1, 7) = ?
      GROUP BY category
      ORDER BY amount DESC`,
    [month],
  );

  return rows;
}
