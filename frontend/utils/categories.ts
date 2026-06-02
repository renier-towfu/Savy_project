export type TransactionType = 'income' | 'expense';

export type Category =
  | 'food'
  | 'transport'
  | 'housing'
  | 'entertainment'
  | 'health'
  | 'education'
  | 'shopping'
  | 'utilities'
  | 'salary'
  | 'freelance'
  | 'investment'
  | 'business'
  | 'allowance'
  | 'other';

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  description: string;
  date: string;
  createdAt: string;
  updatedAt: string;
};

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

export type Budget = {
  id: string;
  category: Category;
  limitAmount: number;
  month: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetInput = Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>;

export const EXPENSE_CATEGORIES: Category[] = [
  'food',
  'transport',
  'housing',
  'entertainment',
  'health',
  'education',
  'shopping',
  'utilities',
  'other',
];

export const INCOME_CATEGORIES: Category[] = [
  'salary',
  'freelance',
  'investment',
  'business',
  'allowance',
  'other',
];

export const CATEGORY_LABELS: Record<Category, string> = {
  food: 'Food',
  transport: 'Transport',
  housing: 'Housing',
  entertainment: 'Entertainment',
  health: 'Health',
  education: 'Education',
  shopping: 'Shopping',
  utilities: 'Utilities',
  salary: 'Salary',
  freelance: 'Freelance',
  investment: 'Investment',
  business: 'Business',
  allowance: 'Allowance',
  other: 'Other',
};

export const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  food: ['food', 'meal', 'lunch', 'dinner', 'breakfast', 'snack', 'grocery', 'groceries', 'coffee', 'restaurant', 'pagkain'],
  transport: ['transport', 'fare', 'bus', 'jeep', 'jeepney', 'taxi', 'grab', 'uber', 'gas', 'fuel', 'pamasahe'],
  housing: ['housing', 'rent', 'condo', 'apartment', 'mortgage', 'house'],
  entertainment: ['entertainment', 'movie', 'cinema', 'netflix', 'spotify', 'game', 'gaming', 'concert'],
  health: ['health', 'medicine', 'doctor', 'hospital', 'pharmacy', 'gamot'],
  education: ['education', 'school', 'tuition', 'book', 'books', 'course'],
  shopping: ['shopping', 'clothes', 'clothing', 'shoes', 'mall', 'lazada', 'shopee'],
  utilities: ['utilities', 'electric', 'electricity', 'water', 'internet', 'wifi', 'phone', 'bill', 'bills', 'meralco'],
  salary: ['salary', 'paycheck', 'sweldo'],
  freelance: ['freelance', 'client', 'project'],
  investment: ['investment', 'dividend', 'interest', 'stocks'],
  business: ['business', 'sales', 'revenue'],
  allowance: ['allowance', 'baon'],
  other: ['other', 'misc', 'miscellaneous'],
};

export function categoriesForType(type: TransactionType) {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
