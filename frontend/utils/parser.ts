import {
  CATEGORY_KEYWORDS,
  Category,
  TransactionInput,
  TransactionType,
  categoriesForType,
} from './categories';

const EXPENSE_WORDS = [
  'spent',
  'spend',
  'paid',
  'pay',
  'bought',
  'buy',
  'purchased',
  'cost',
  'expense',
  'nagbayad',
  'nagastos',
  'bumili',
];

const INCOME_WORDS = [
  'received',
  'receive',
  'earned',
  'earn',
  'got',
  'income',
  'salary',
  'deposited',
  'natanggap',
  'kita',
  'sweldo',
];

export type ParserResult =
  | { ok: true; transaction: TransactionInput }
  | { ok: false; error: string };

const today = () => new Date().toISOString().slice(0, 10);

function includesAny(text: string, words: string[]) {
  return words.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(text));
}

export function parseAmount(text: string) {
  const normalized = text.replace(/,/g, '');
  const match = normalized.match(/(?:php|peso|pesos|p)?\s*(\d+(?:\.\d{1,2})?)/i);
  if (!match) return null;

  const amount = Number.parseFloat(match[1]);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function parseTransactionText(text: string): ParserResult {
  const cleaned = text.trim();
  if (!cleaned) return { ok: false, error: 'Enter a phrase to parse.' };

  const lower = cleaned.toLowerCase();
  const type: TransactionType = includesAny(lower, INCOME_WORDS) ? 'income' : 'expense';
  const amount = parseAmount(lower);

  if (!amount) {
    return { ok: false, error: 'Could not find a valid amount.' };
  }

  let category: Category = type === 'income' ? 'salary' : 'other';
  const validCategories = categoriesForType(type);

  for (const candidate of validCategories) {
    const keywords = CATEGORY_KEYWORDS[candidate];
    if (keywords.some((keyword) => new RegExp(`\\b${keyword}\\b`, 'i').test(lower))) {
      category = candidate;
      break;
    }
  }

  return {
    ok: true,
    transaction: {
      type,
      amount,
      category,
      description: cleaned,
      date: today(),
    },
  };
}

export function validateTransaction(input: TransactionInput): ParserResult {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: 'Amount must be greater than zero.' };
  }

  if (!categoriesForType(input.type).includes(input.category)) {
    return { ok: false, error: 'Category does not match transaction type.' };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { ok: false, error: 'Date must use YYYY-MM-DD format.' };
  }

  return { ok: true, transaction: input };
}
