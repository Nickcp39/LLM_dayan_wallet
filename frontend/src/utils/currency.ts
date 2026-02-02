import { Currency } from '../services/ExchangeRateService';

// 获取货币符号
export function getCurrencySymbol(currency: Currency): string {
  return currency === 'USD' ? '$' : '¥';
}

// 格式化金额显示
export function formatCurrency(amount: number, currency: Currency): string {
  const symbol = getCurrencySymbol(currency);
  return `${symbol}${amount.toFixed(2)}`;
}

// 格式化金额显示（带货币代码）
export function formatCurrencyWithCode(amount: number, currency: Currency): string {
  return `${amount.toFixed(2)} ${currency}`;
}
