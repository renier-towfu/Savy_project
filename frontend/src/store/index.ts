/**
 * PocketPilot — Zustand Stores
 * All stores call backend service layer. Zero business logic here.
 */

import { create } from 'zustand';
import type {
  Transaction, Budget, SavingsGoal, AIInsight,
  BudgetUtilization, GoalProgress, HealthScore, MonthlySummary,
  TransactionType, Category,
} from '../../shared/types';
import {
  TransactionService, BudgetService, GoalService,
  AIService, VoiceService, AssistantService,
} from '../services/serviceAdapter';

// ─── TRANSACTION STORE ────────────────────────────────────────────────────────

interface TransactionState {
  transactions: Transaction[];
  summary: MonthlySummary | null;
  loading: boolean;
  fetchAll: () => Promise<void>;
  addTransaction: (params: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  fetchSummary: (month?: string) => Promise<void>;
}

export const useTransactionStore = create<TransactionState>((set) => ({
  transactions: [],
  summary: null,
  loading: false,

  fetchAll: async () => {
    set({ loading: true });
    const transactions = await TransactionService.getAll();
    set({ transactions, loading: false });
  },

  addTransaction: async (params) => {
    await TransactionService.add(params);
    const transactions = await TransactionService.getAll();
    set({ transactions });
  },

  deleteTransaction: async (id) => {
    await TransactionService.delete(id);
    const transactions = await TransactionService.getAll();
    set({ transactions });
  },

  fetchSummary: async (month) => {
    const summary = await TransactionService.monthlySummary(month);
    set({ summary });
  },
}));

// ─── BUDGET STORE ─────────────────────────────────────────────────────────────

interface BudgetState {
  budgets: Budget[];
  utilizations: BudgetUtilization[];
  loading: boolean;
  fetchBudgets: (month?: string) => Promise<void>;
  addBudget: (category: Category, limit: number, month?: string) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  fetchUtilizations: (month?: string) => Promise<void>;
}

export const useBudgetStore = create<BudgetState>((set) => ({
  budgets: [],
  utilizations: [],
  loading: false,

  fetchBudgets: async (month) => {
    set({ loading: true });
    const budgets = await BudgetService.getAll();
    set({ budgets, loading: false });
  },

  addBudget: async (category, limit, month) => {
    await BudgetService.add(category, limit, month);
    const budgets = await BudgetService.getAll();
    set({ budgets });
  },

  deleteBudget: async (id) => {
    await BudgetService.delete(id);
    const budgets = await BudgetService.getAll();
    set({ budgets });
  },

  fetchUtilizations: async (month) => {
    const utilizations = await BudgetService.utilizations(month);
    set({ utilizations });
  },
}));

// ─── GOAL STORE ───────────────────────────────────────────────────────────────

interface GoalState {
  goals: SavingsGoal[];
  progress: GoalProgress[];
  loading: boolean;
  fetchGoals: () => Promise<void>;
  addGoal: (name: string, target: number, deadline?: string) => Promise<void>;
  contributeToGoal: (id: string, amount: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

export const useGoalStore = create<GoalState>((set) => ({
  goals: [],
  progress: [],
  loading: false,

  fetchGoals: async () => {
    set({ loading: true });
    const [goals, progress] = await Promise.all([
      GoalService.getAll(),
      GoalService.allProgress(),
    ]);
    set({ goals, progress, loading: false });
  },

  addGoal: async (name, target, deadline) => {
    await GoalService.add(name, target, deadline);
    const [goals, progress] = await Promise.all([GoalService.getAll(), GoalService.allProgress()]);
    set({ goals, progress });
  },

  contributeToGoal: async (id, amount) => {
    await GoalService.contribute(id, amount);
    const [goals, progress] = await Promise.all([GoalService.getAll(), GoalService.allProgress()]);
    set({ goals, progress });
  },

  deleteGoal: async (id) => {
    await GoalService.delete(id);
    const [goals, progress] = await Promise.all([GoalService.getAll(), GoalService.allProgress()]);
    set({ goals, progress });
  },
}));

// ─── AI STORE ─────────────────────────────────────────────────────────────────

interface AIState {
  insights: AIInsight[];
  healthScore: HealthScore | null;
  loading: boolean;
  generateInsights: (month?: string) => Promise<void>;
  fetchInsights: () => Promise<void>;
  fetchHealthScore: (month?: string) => Promise<void>;
}

export const useAIStore = create<AIState>((set) => ({
  insights: [],
  healthScore: null,
  loading: false,

  generateInsights: async (month) => {
    set({ loading: true });
    const insights = await AIService.generateInsights(month);
    set({ insights, loading: false });
  },

  fetchInsights: async () => {
    const insights = await AIService.getInsights();
    set({ insights });
  },

  fetchHealthScore: async (month) => {
    const healthScore = await AIService.healthScore(month);
    set({ healthScore });
  },
}));

// ─── ASSISTANT STORE ──────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface AssistantState {
  messages: Message[];
  voiceMode: 'transaction' | 'assistant';
  processing: boolean;
  sendMessage: (text: string) => Promise<void>;
  processVoice: (text: string) => Promise<void>;
  setVoiceMode: (mode: 'transaction' | 'assistant') => void;
  clearMessages: () => void;
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  messages: [],
  voiceMode: 'assistant',
  processing: false,

  sendMessage: async (text) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    set(s => ({ messages: [...s.messages, userMsg], processing: true }));

    const result = await AssistantService.ask(text);
    const assistantMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: result.response,
      timestamp: new Date().toISOString(),
    };
    set(s => ({ messages: [...s.messages, assistantMsg], processing: false }));
  },

  processVoice: async (text) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: `🎙 ${text}`,
      timestamp: new Date().toISOString(),
    };
    set(s => ({ messages: [...s.messages, userMsg], processing: true }));

    const result = await VoiceService.processInput(text);
    const assistantMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: result.message,
      timestamp: new Date().toISOString(),
    };
    set(s => ({ messages: [...s.messages, assistantMsg], processing: false }));
  },

  setVoiceMode: (voiceMode) => set({ voiceMode }),
  clearMessages: () => set({ messages: [] }),
}));
