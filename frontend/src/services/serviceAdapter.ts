/**
 * PocketPilot — Service Adapter (Offline Bridge)
 * Simulates the Python backend via AsyncStorage + pure JS logic.
 * When running alongside Python, this can be replaced with
 * a local socket/file bridge. For Expo Go: fully self-contained.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import type {
  Transaction, Budget, SavingsGoal, AIInsight,
  BudgetUtilization, GoalProgress, HealthScore,
  MonthlySummary, VoiceResult, AssistantResponse,
  TransactionType, Category,
} from '../../shared/types';

const today = () => new Date().toISOString().split('T')[0];
const thisMonth = () => new Date().toISOString().slice(0, 7);
const CURRENCY = '₱';
const fmt = (n: number) => `${CURRENCY}${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

// ─── STORAGE HELPERS ─────────────────────────────────────────────────────────

async function load<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function save<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

// ─── TRANSACTION SERVICE ──────────────────────────────────────────────────────

export const TransactionService = {
  async getAll(): Promise<Transaction[]> {
    const txs = await load<Transaction>('transactions');
    return txs.sort((a, b) => b.date.localeCompare(a.date));
  },

  async add(params: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> {
    const txs = await load<Transaction>('transactions');
    const tx: Transaction = {
      ...params,
      id: uuidv4(),
      created_at: new Date().toISOString(),
    };
    txs.push(tx);
    await save('transactions', txs);
    return tx;
  },

  async delete(id: string): Promise<void> {
    const txs = await load<Transaction>('transactions');
    await save('transactions', txs.filter(t => t.id !== id));
  },

  async getByMonth(month: string): Promise<Transaction[]> {
    const txs = await load<Transaction>('transactions');
    return txs.filter(t => t.date.startsWith(month));
  },

  async totalByType(type: TransactionType, month?: string): Promise<number> {
    const all = month ? await this.getByMonth(month) : await this.getAll();
    return all.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  },

  async categoryBreakdown(month?: string): Promise<Record<string, number>> {
    const all = month ? await this.getByMonth(month) : await this.getAll();
    const expenses = all.filter(t => t.type === 'expense');
    return expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
  },

  async monthlySummary(month?: string): Promise<MonthlySummary> {
    const m = month || thisMonth();
    const txs = await this.getByMonth(m);
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const cats = txs.filter(t => t.type === 'expense').reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
    return {
      month: m, income, expenses,
      balance: income - expenses,
      tx_count: txs.length,
      categories: cats,
      savings_rate: income > 0 ? Math.max(0, ((income - expenses) / income) * 100) : 0,
    };
  },
};

// ─── BUDGET SERVICE ────────────────────────────────────────────────────────────

export const BudgetService = {
  async getAll(): Promise<Budget[]> {
    return load<Budget>('budgets');
  },

  async getByMonth(month: string): Promise<Budget[]> {
    const all = await load<Budget>('budgets');
    return all.filter(b => b.month === month);
  },

  async add(category: Category, limit: number, month?: string): Promise<Budget> {
    const budgets = await load<Budget>('budgets');
    const m = month || thisMonth();
    const existing = budgets.findIndex(b => b.category === category && b.month === m);
    const budget: Budget = {
      id: uuidv4(),
      category, limit, month: m,
      created_at: new Date().toISOString(),
    };
    if (existing >= 0) budgets[existing] = budget;
    else budgets.push(budget);
    await save('budgets', budgets);
    return budget;
  },

  async delete(id: string): Promise<void> {
    const budgets = await load<Budget>('budgets');
    await save('budgets', budgets.filter(b => b.id !== id));
  },

  async utilizations(month?: string): Promise<BudgetUtilization[]> {
    const m = month || thisMonth();
    const budgets = await this.getByMonth(m);
    const cats = await TransactionService.categoryBreakdown(m);
    return budgets.map(b => {
      const spent = cats[b.category] || 0;
      const utilization = b.limit > 0 ? (spent / b.limit) * 100 : 0;
      return {
        category: b.category,
        limit: b.limit,
        spent,
        remaining: b.limit - spent,
        utilization: Math.round(utilization * 10) / 10,
        overspending: spent > b.limit,
      };
    }).sort((a, b) => b.utilization - a.utilization);
  },
};

// ─── GOAL SERVICE ─────────────────────────────────────────────────────────────

export const GoalService = {
  async getAll(): Promise<SavingsGoal[]> {
    return load<SavingsGoal>('goals');
  },

  async add(name: string, target: number, deadline?: string): Promise<SavingsGoal> {
    const goals = await load<SavingsGoal>('goals');
    const goal: SavingsGoal = {
      id: uuidv4(), name, target, current: 0,
      deadline, status: 'active',
      created_at: new Date().toISOString(),
    };
    goals.push(goal);
    await save('goals', goals);
    return goal;
  },

  async contribute(id: string, amount: number): Promise<SavingsGoal | null> {
    const goals = await load<SavingsGoal>('goals');
    const idx = goals.findIndex(g => g.id === id);
    if (idx < 0) return null;
    goals[idx].current = Math.min(goals[idx].current + amount, goals[idx].target);
    if (goals[idx].current >= goals[idx].target) goals[idx].status = 'completed';
    await save('goals', goals);
    return goals[idx];
  },

  async delete(id: string): Promise<void> {
    const goals = await load<SavingsGoal>('goals');
    await save('goals', goals.filter(g => g.id !== id));
  },

  async allProgress(): Promise<GoalProgress[]> {
    const goals = await load<SavingsGoal>('goals');
    return goals.map(g => ({
      ...g,
      remaining: Math.max(g.target - g.current, 0),
      progress_pct: g.target > 0 ? Math.min((g.current / g.target) * 100, 100) : 0,
      forecast: g.deadline ? 'on_track' : 'no_deadline',
      days_left: g.deadline
        ? Math.max(0, Math.ceil((new Date(g.deadline).getTime() - Date.now()) / 86400000))
        : undefined,
    }));
  },
};

// ─── AI INSIGHTS ENGINE (JS Port) ────────────────────────────────────────────

export const AIService = {
  async healthScore(month?: string): Promise<HealthScore> {
    const m = month || thisMonth();
    const summary = await TransactionService.monthlySummary(m);
    const utils = await BudgetService.utilizations(m);
    let score = 100;
    const reasons: string[] = [];

    if (summary.tx_count === 0) return { score: 0, grade: 'N/A', month: m, reasons: ['No transactions yet'] };

    if (summary.income > 0 && summary.expenses > summary.income) {
      score -= Math.min(40, Math.floor(((summary.expenses - summary.income) / summary.income) * 100));
      reasons.push(`Expenses exceed income by ${fmt(Math.abs(summary.balance))}`);
    }
    if (summary.income === 0) { score -= 20; reasons.push('No income recorded'); }
    else if (summary.savings_rate < 5) { score -= 25; reasons.push(`Savings rate critically low: ${summary.savings_rate.toFixed(1)}%`); }
    else if (summary.savings_rate < 10) { score -= 15; reasons.push(`Savings rate below 10%: ${summary.savings_rate.toFixed(1)}%`); }
    else if (summary.savings_rate < 20) { score -= 5; }

    const cats = Object.entries(summary.categories).sort((a, b) => b[1] - a[1]);
    if (summary.expenses > 0 && cats.length > 0) {
      const [topCat, topAmt] = cats[0];
      const pct = (topAmt / summary.expenses) * 100;
      if (pct > 60) { score -= 15; reasons.push(`${topCat} takes ${pct.toFixed(0)}% of expenses`); }
      else if (pct > 40) { score -= 8; reasons.push(`${topCat} takes ${pct.toFixed(0)}% of expenses`); }
    }

    const over = utils.filter(u => u.overspending);
    if (over.length >= 3) { score -= 15; reasons.push(`Overspending in ${over.length} categories`); }
    else if (over.length >= 1) { score -= 7; reasons.push(`Overspending in ${over[0].category}`); }

    score = Math.max(0, Math.min(100, score));
    const grade = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : score >= 30 ? 'Poor' : 'Critical';
    return { score, grade, month: m, reasons: reasons.length ? reasons : ['Finances look healthy!'] };
  },

  async generateInsights(month?: string): Promise<AIInsight[]> {
    const m = month || thisMonth();
    const summary = await TransactionService.monthlySummary(m);
    const utils = await BudgetService.utilizations(m);
    const health = await this.healthScore(m);
    const goals = await GoalService.allProgress();
    const insights: AIInsight[] = [];
    const now = new Date().toISOString();
    const mk = (type: AIInsight['type'], severity: AIInsight['severity'], title: string, message: string): AIInsight =>
      ({ id: uuidv4(), type, severity, title, message, generated_at: now });

    if (summary.tx_count === 0) {
      return [mk('summary', 'low', 'No Transactions Yet', 'Start tracking income and expenses to see insights.')];
    }

    insights.push(mk('summary', 'low', `Monthly Summary — ${m}`,
      `Income: ${fmt(summary.income)} | Expenses: ${fmt(summary.expenses)} | Balance: ${fmt(summary.balance)} | Savings: ${summary.savings_rate.toFixed(1)}%`));

    if (summary.savings_rate < 10 && summary.income > 0)
      insights.push(mk('recommendation', 'high', 'Low Savings Rate',
        `At ${summary.savings_rate.toFixed(1)}%, below the 20% target. Aim to save ${fmt(summary.income * 0.2)}/month.`));

    const cats = Object.entries(summary.categories).sort((a, b) => b[1] - a[1]);
    if (summary.expenses > 0 && cats.length > 0) {
      const [topCat, topAmt] = cats[0];
      const pct = (topAmt / summary.expenses) * 100;
      if (pct > 40)
        insights.push(mk('warning', 'medium', `High ${topCat} Spending`,
          `${topCat} is ${pct.toFixed(0)}% of expenses (${fmt(topAmt)}). Review if this aligns with your priorities.`));
    }

    utils.filter(u => u.overspending).forEach(u =>
      insights.push(mk('warning', 'high', `Budget Exceeded: ${u.category}`,
        `Spent ${fmt(u.spent)} vs budget ${fmt(u.limit)} (${u.utilization.toFixed(0)}% used).`)));

    utils.filter(u => u.utilization >= 80 && !u.overspending).forEach(u =>
      insights.push(mk('warning', 'medium', `Near Budget Limit: ${u.category}`,
        `${u.utilization.toFixed(0)}% used. ${fmt(u.remaining)} remaining.`)));

    if (health.score < 50)
      insights.push(mk('recommendation', 'high', `Financial Health: ${health.grade} (${health.score}/100)`,
        `Needs attention. ${health.reasons[0] || ''}`));

    if (summary.savings_rate >= 20)
      insights.push(mk('achievement', 'low', 'Excellent Savings Rate!',
        `You're saving ${summary.savings_rate.toFixed(1)}% — above target. Consider investing the surplus.`));

    goals.filter(g => g.status === 'active' && g.progress_pct >= 80).forEach(g =>
      insights.push(mk('achievement', 'low', `Almost There: ${g.name}`,
        `${g.progress_pct.toFixed(0)}% complete! Only ${fmt(g.remaining)} left.`)));

    await AsyncStorage.setItem('insights', JSON.stringify(insights));
    return insights;
  },

  async getInsights(): Promise<AIInsight[]> {
    try {
      const raw = await AsyncStorage.getItem('insights');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  },
};

// ─── VOICE SERVICE ─────────────────────────────────────────────────────────────

const EXPENSE_KW = ['spent','spend','paid','pay','bought','buy','purchased','used','cost','expense','nagbayad','nagastos','bumili'];
const INCOME_KW  = ['received','receive','earned','earn','got','income','salary','deposited','natanggap','kita','sweldo'];
const QUESTION_KW = ['what','how much','show','tell me','balance','total','summary','status','how many','magkano','ano'];

const CAT_MAP: Record<string, Category> = {
  food:'food', eat:'food', eating:'food', meal:'food', lunch:'food', dinner:'food',
  breakfast:'food', snack:'food', grocery:'food', groceries:'food', restaurant:'food', coffee:'food', pagkain:'food',
  transport:'transport', jeep:'transport', jeepney:'transport', grab:'transport', uber:'transport',
  bus:'transport', taxi:'transport', gas:'transport', fuel:'transport', fare:'transport', pamasahe:'transport',
  rent:'housing', housing:'housing', house:'housing', condo:'housing', apartment:'housing',
  entertainment:'entertainment', movie:'entertainment', cinema:'entertainment', netflix:'entertainment',
  spotify:'entertainment', game:'entertainment', gaming:'entertainment', drinks:'entertainment', bar:'entertainment',
  health:'health', medicine:'health', doctor:'health', hospital:'health', pharmacy:'health', gamot:'health',
  education:'education', school:'education', tuition:'education', books:'education', course:'education',
  shopping:'shopping', clothes:'shopping', clothing:'shopping', shoes:'shopping', mall:'shopping', lazada:'shopping', shopee:'shopping',
  utilities:'utilities', electric:'utilities', electricity:'utilities', water:'utilities',
  internet:'utilities', wifi:'utilities', phone:'utilities', bill:'utilities', bills:'utilities', meralco:'utilities',
  salary:'salary', sweldo:'salary', paycheck:'salary', freelance:'freelance', investment:'investment',
};

function parseVoiceTransaction(text: string): { type: TransactionType; amount: number; category: Category; description: string } | null {
  const lower = text.toLowerCase();
  let type: TransactionType = 'expense';
  if (INCOME_KW.some(k => lower.includes(k))) type = 'income';

  const amountMatch = lower.replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1]);
  if (isNaN(amount) || amount <= 0) return null;

  let category: Category = type === 'income' ? 'salary' : 'other';
  for (const [kw, cat] of Object.entries(CAT_MAP)) {
    if (new RegExp(`\\b${kw}\\b`).test(lower)) { category = cat; break; }
  }

  return { type, amount, category, description: text.trim() };
}

function classifyVoiceIntent(text: string): 'transaction' | 'assistant' {
  const lower = text.toLowerCase();
  if (text.includes('?') || QUESTION_KW.some(k => lower.startsWith(k) || lower.includes(` ${k} `))) return 'assistant';
  if (EXPENSE_KW.some(k => lower.includes(k)) || INCOME_KW.some(k => lower.includes(k))) return 'transaction';
  return 'transaction';
}

// Simple intent classifier for assistant
function classifyAssistantIntent(text: string): string {
  const lower = text.toLowerCase();
  if (/balance|how much.*have|remaining.*money|cash left/.test(lower)) return 'GET_BALANCE';
  if (/expense|spent|spending|gastos/.test(lower)) return 'GET_TOTAL_EXPENSE';
  if (/income|earned|salary|kita/.test(lower)) return 'GET_TOTAL_INCOME';
  if (/saving|tipid|nakatipid/.test(lower)) return 'GET_SAVINGS';
  if (/top category|biggest.*spend|most.*spent|where.*money/.test(lower)) return 'GET_TOP_CATEGORY';
  if (/budget|badyet/.test(lower)) return 'GET_BUDGET_STATUS';
  if (/health|score|grade/.test(lower)) return 'GET_HEALTH_SCORE';
  if (/goal|target|progress/.test(lower)) return 'GET_GOALS';
  if (/summary|overview|this month|monthly/.test(lower)) return 'GET_SUMMARY';
  return 'UNKNOWN';
}

export const VoiceService = {
  async processInput(text: string): Promise<VoiceResult> {
    const mode = classifyVoiceIntent(text);

    if (mode === 'transaction') {
      const parsed = parseVoiceTransaction(text);
      if (!parsed) return { mode: 'transaction', success: false, message: `Couldn't find an amount in: "${text}"` };
      const tx = await TransactionService.add({ ...parsed, date: today() });
      return {
        mode: 'transaction', success: true,
        message: `Added ${parsed.type}: ${fmt(parsed.amount)} for ${parsed.category}`,
        transaction: tx,
      };
    } else {
      const answer = await AssistantService.ask(text);
      return { mode: 'assistant', success: true, message: answer.response, intent: answer.intent, data: answer.data };
    }
  },
};

// ─── ASSISTANT SERVICE ────────────────────────────────────────────────────────

export const AssistantService = {
  async ask(text: string): Promise<AssistantResponse> {
    const intent = classifyAssistantIntent(text);
    const month = thisMonth();
    const summary = await TransactionService.monthlySummary(month);
    const utils = await BudgetService.utilizations(month);
    const goals = await GoalService.allProgress();
    const health = await AIService.healthScore(month);

    let response = '';
    let data: Record<string, unknown> = {};

    switch (intent) {
      case 'GET_BALANCE':
        response = `Your balance for ${month} is ${fmt(summary.balance)} (${summary.balance >= 0 ? 'positive' : 'negative'}). Income: ${fmt(summary.income)}, Expenses: ${fmt(summary.expenses)}.`;
        data = { balance: summary.balance, income: summary.income, expenses: summary.expenses };
        break;
      case 'GET_TOTAL_EXPENSE':
        response = `You've spent ${fmt(summary.expenses)} in ${month}.`;
        data = { expenses: summary.expenses };
        break;
      case 'GET_TOTAL_INCOME':
        response = `You've earned ${fmt(summary.income)} in ${month}.`;
        data = { income: summary.income };
        break;
      case 'GET_SAVINGS': {
        const saved = summary.income - summary.expenses;
        response = saved > 0
          ? `You've saved ${fmt(saved)} (${summary.savings_rate.toFixed(1)}% savings rate) this month.`
          : `You're spending more than you earn. Savings rate: ${summary.savings_rate.toFixed(1)}%.`;
        data = { savings_rate: summary.savings_rate, saved };
        break;
      }
      case 'GET_TOP_CATEGORY': {
        const cats = Object.entries(summary.categories).sort((a, b) => b[1] - a[1]);
        if (cats.length > 0) {
          response = `Your top spending category in ${month} is ${cats[0][0]} at ${fmt(cats[0][1])}.`;
          data = { category: cats[0][0], amount: cats[0][1] };
        } else {
          response = 'No expense categories found this month.';
        }
        break;
      }
      case 'GET_BUDGET_STATUS': {
        const over = utils.filter(u => u.overspending);
        response = over.length > 0
          ? `Over budget in: ${over.map(u => u.category).join(', ')}.`
          : utils.length === 0
            ? 'No budgets set yet.'
            : `All ${utils.length} budgets are within limits.`;
        data = { utilizations: utils };
        break;
      }
      case 'GET_HEALTH_SCORE':
        response = `Your financial health score is ${health.score}/100 (${health.grade}). ${health.reasons[0] || ''}`;
        data = health;
        break;
      case 'GET_GOALS': {
        const active = goals.filter(g => g.status === 'active');
        response = active.length === 0
          ? 'No active savings goals. Add one in the Goals tab.'
          : `Active goals: ${active.map(g => `${g.name} ${g.progress_pct.toFixed(0)}%`).join(' | ')}`;
        data = { goals };
        break;
      }
      case 'GET_SUMMARY':
        response = `Month ${month}: Income ${fmt(summary.income)}, Expenses ${fmt(summary.expenses)}, Balance ${fmt(summary.balance)}, Savings ${summary.savings_rate.toFixed(1)}%.`;
        data = summary;
        break;
      default:
        response = "I can answer questions about your balance, income, expenses, savings, budget, goals, or monthly summary. Try: 'What's my balance?'";
    }

    return { intent, response, data, month };
  },
};
