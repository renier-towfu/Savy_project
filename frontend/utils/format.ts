export const currency = (amount: number) =>
  `PHP ${Math.abs(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const signedCurrency = (amount: number, type?: 'income' | 'expense') => {
  const sign = type ? (type === 'income' ? '+' : '-') : amount < 0 ? '-' : '';
  return `${sign}${currency(amount)}`;
};

export const currentMonth = () => new Date().toISOString().slice(0, 7);

export const percent = (value: number) => `${Math.round(value)}%`;
