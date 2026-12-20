export const COMMON_CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', symbol: 'CN¥', name: 'Chinese Yuan' },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso' },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
] as const;

export type CurrencyCode = 'USD' | 'INR';
export const USD_TO_INR_RATE = 83;
export const CURRENCY_STORAGE_KEY = 'peoplepilot-currency';

const currencySymbols: Record<string, string> = Object.fromEntries(COMMON_CURRENCIES.map(({ code, symbol }) => [code, symbol ?? code]));
let activeCurrency: CurrencyCode = 'USD';

export function getActiveCurrency(): CurrencyCode {
  return activeCurrency;
}

export function setActiveCurrency(currency: CurrencyCode): void {
  activeCurrency = currency;
}

export function currencyLabel(currency: string): string {
  const item = COMMON_CURRENCIES.find(({ code }) => code === currency);
  return item ? `${item.symbol} — ${item.name}` : currencySymbols[currency] ? `${currencySymbols[currency]} — ${currency}` : currency;
}

export function formatCurrency(amount: number | string, sourceCurrency: string, targetCurrency: CurrencyCode = getActiveCurrency()): string {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) return `${currencySymbols[targetCurrency] ?? targetCurrency} ${amount}`;
  const convertedAmount = sourceCurrency === 'INR' && targetCurrency === 'USD'
    ? numericAmount / USD_TO_INR_RATE
    : sourceCurrency === 'USD' && targetCurrency === 'INR'
      ? numericAmount * USD_TO_INR_RATE
      : numericAmount;
  try {
    return new Intl.NumberFormat(targetCurrency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: targetCurrency,
      currencyDisplay: 'symbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(convertedAmount);
  } catch {
    return `${currencySymbols[targetCurrency] ?? targetCurrency} ${convertedAmount.toFixed(2)}`;
  }
}
