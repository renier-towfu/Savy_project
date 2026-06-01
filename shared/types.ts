// PocketPilot — Shared Type Contracts
// Used by both frontend stores and backend bridge

export type TransactionType = 'income' | 'expense';

export type Category =
  | 'food' | 'transport' | 'housing' | 'entertainment'
  | 'health' | 'education' | 'shopping' | 'utilities'
  | 'savings' | 'salary' | 'freelance' | 'investment' | 'other';

export type InsightType = 'warning' | 'recommendation' | 'summary' | 'achievement';
export type InsightSeverity = 'low' | 'medium' | 'high';
export type GoalStatus = 'active' | 'completed' | 'paused';

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: Category;
  description: string;
  date: string;
  created_at: string;
}

export interface Budget {
  id: string;
  category: Category;
  limit: number;
  month: string;
  created_at: string;
}

export interface BudgetUtilization {
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  utilization: number;
  overspending: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline?: string;
  status: GoalStatus;
  created_at: string;
}

export interface GoalProgress extends SavingsGoal {
  remaining: number;
  progress_pct: number;
  forecast: string;
  days_left?: number;
}

export interface AIInsight {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  message: string;
  generated_at: string;
}

export interface HealthScore {
  score: number;
  grade: string;
  month: string;
  reasons: string[];
}

export interface MonthlySummary {
  month: string;
  income: number;
  expenses: number;
  balance: number;
  tx_count: number;
  categories: Record<string, number>;
  savings_rate: number;
}

export interface VoiceResult {
  mode: 'transaction' | 'assistant';
  success: boolean;
  message: string;
  transaction?: Transaction;
  intent?: string;
  data?: Record<string, unknown>;
}

export interface AssistantResponse {
  intent: string;
  response: string;
  data: Record<string, unknown>;
  month: string;
}
