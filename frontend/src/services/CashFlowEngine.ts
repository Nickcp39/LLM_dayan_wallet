import { Transaction, Asset, Debt, EmergencyFund } from '../db/database';
import { exchangeRateService, Currency } from './ExchangeRateService';

// ========== 货币转换辅助函数 ==========

// 将交易转换为统一货币（用于计算）
export async function convertTransactionsToBaseCurrency(
  transactions: Transaction[],
  baseCurrency: Currency
): Promise<Transaction[]> {
  const converted = await Promise.all(
    transactions.map(async (tx) => {
      if (tx.currency === baseCurrency) {
        return tx;
      }
      const convertedAmount = await exchangeRateService.convert(
        tx.amount,
        tx.currency,
        baseCurrency,
        tx.date
      );
      return {
        ...tx,
        amount: convertedAmount,
        currency: baseCurrency
      };
    })
  );
  return converted;
}

// ========== 基础现金流计算 ==========

// 计算主动收入总和
export const calculateActiveIncome = (transactions: Transaction[]): number => {
  return transactions
    .filter(t => t.type === 'active_income')
    .reduce((sum, t) => sum + t.amount, 0);
};

// 计算被动收入总和
export const calculatePassiveIncome = (transactions: Transaction[]): number => {
  return transactions
    .filter(t => t.type === 'passive_income')
    .reduce((sum, t) => sum + t.amount, 0);
};

// 计算硬支出总和
export const calculateHardExpenses = (transactions: Transaction[]): number => {
  return transactions
    .filter(t => t.type === 'hard_expense')
    .reduce((sum, t) => sum + t.amount, 0);
};

// 计算软支出总和
export const calculateFlexExpenses = (transactions: Transaction[]): number => {
  return transactions
    .filter(t => t.type === 'flex_expense')
    .reduce((sum, t) => sum + t.amount, 0);
};

// 计算资产投入总和
export const calculateAssetBuild = (transactions: Transaction[]): number => {
  return transactions
    .filter(t => t.type === 'asset_build')
    .reduce((sum, t) => sum + t.amount, 0);
};

// 计算总收入（主动 + 被动）
export const calculateTotalIncome = (transactions: Transaction[]): number => {
  return calculateActiveIncome(transactions) + calculatePassiveIncome(transactions);
};

// 计算总支出（硬支出 + 软支出）
export const calculateTotalExpenses = (transactions: Transaction[]): number => {
  return calculateHardExpenses(transactions) + calculateFlexExpenses(transactions);
};

// ========== 兼容旧函数（向后兼容）==========

// 计算必要支出总和（兼容旧代码，映射到硬支出）
export const calculateEssentialExpenses = (transactions: Transaction[]): number => {
  return calculateHardExpenses(transactions);
};

// ========== 核心指标计算 ==========

// 计算财务自由率（现金流覆盖率）
// 公式：被动收入 / 硬支出
// 当比率 >= 1.0 时，意味着被动收入能覆盖硬支出，实现财务自由
export const calculateFreedomRatio = (transactions: Transaction[]): number => {
  const passiveIncome = calculatePassiveIncome(transactions);
  const hardExpenses = calculateHardExpenses(transactions);
  
  // 避免除以 0
  if (hardExpenses === 0) return 0;
  
  return (passiveIncome / hardExpenses) * 100;  // 返回百分比
};

// 计算现金流差额（每月被动收入 - 硬支出）
export const calculateCashFlowGap = (transactions: Transaction[]): number => {
  return calculatePassiveIncome(transactions) - calculateHardExpenses(transactions);
};

// ========== 风险加权计算 ==========

// 计算风险加权主动收入
// 公式：主动收入 * p_keep
export const calculateRiskAdjustedIncome = (
  transactions: Transaction[],
  pKeep: number = 1.0
): number => {
  const activeIncome = calculateActiveIncome(transactions);
  return activeIncome * pKeep;
};

// 计算安全边际
// 公式：(风险加权主动收入 + 被动收入) - 硬支出
export const calculateSafetyMargin = (
  transactions: Transaction[],
  pKeep: number = 1.0
): number => {
  const riskAdjustedActive = calculateRiskAdjustedIncome(transactions, pKeep);
  const passiveIncome = calculatePassiveIncome(transactions);
  const hardExpenses = calculateHardExpenses(transactions);
  
  return riskAdjustedActive + passiveIncome - hardExpenses;
};

// 计算风险加权安全边际 (Risk-Adjusted Margin)
// 公式：资产工资 + E[主动收入] - 硬支出
// 其中 E[主动收入] = p_keep * 主动收入 + (1 - p_keep) * EI（失业金，默认0）
export async function calculateRiskAdjustedMargin(
  transactions: Transaction[],
  assets: Asset[],
  baseCurrency: Currency,
  pKeep: number = 1.0,
  unemploymentBenefit: number = 0
): Promise<number> {
  // 资产工资 = 所有资产的月度净现金流总和（转换为基础货币）
  const assetSalary = await calculateAssetSalary(assets, baseCurrency);
  
  // 期望主动收入
  const activeIncome = calculateActiveIncome(transactions);
  const expectedActiveIncome = pKeep * activeIncome + (1 - pKeep) * unemploymentBenefit;
  
  // 硬支出
  const hardExpenses = calculateHardExpenses(transactions);
  
  return assetSalary + expectedActiveIncome - hardExpenses;
}

// 计算断裂概率（简化版）
// 如果失业情景下缺口 > 0，则断裂概率 ≈ 1 - p_keep
export const calculateProbabilityOfShortfall = (
  transactions: Transaction[],
  assets: Asset[],
  pKeep: number = 1.0,
  unemploymentBenefit: number = 0
): { probability: number; gap: number } => {
  const assetSalary = assets.reduce((sum, asset) => sum + asset.monthlyCashflow, 0);
  const hardExpenses = calculateHardExpenses(transactions);
  
  // 失业情景下的缺口
  const gapLost = hardExpenses - assetSalary - unemploymentBenefit;
  
  if (gapLost > 0) {
    return {
      probability: 1 - pKeep,
      gap: gapLost
    };
  }
  
  return {
    probability: 0,
    gap: 0
  };
};

// ========== 跑道计算 ==========

// 计算跑道（Runway）
// 公式：应急金 / (硬支出 - 被动收入)
// 表示如果明天失业，还能撑几个月
export async function calculateRunway(
  emergencyFund: EmergencyFund | null,
  transactions: Transaction[],
  assets: Asset[],
  baseCurrency: Currency
): Promise<number> {
  if (!emergencyFund || emergencyFund.totalReserve <= 0) {
    return 0;
  }
  
  const hardExpenses = calculateHardExpenses(transactions);
  const assetSalary = await calculateAssetSalary(assets, baseCurrency);
  const passiveIncome = calculatePassiveIncome(transactions);
  
  // 转换应急金为基础货币
  let emergencyReserve = emergencyFund.totalReserve;
  if (emergencyFund.currency !== baseCurrency) {
    emergencyReserve = await exchangeRateService.convert(
      emergencyFund.totalReserve,
      emergencyFund.currency,
      baseCurrency
    );
  }
  
  // 硬支出 - 被动收入（包括资产工资）
  const monthlyBurn = hardExpenses - passiveIncome - assetSalary;
  
  if (monthlyBurn <= 0) {
    return Infinity; // 被动收入已覆盖硬支出，理论上无限跑道
  }
  
  return emergencyReserve / monthlyBurn;
}

// ========== 先付率计算 ==========

// 计算先付率 (Pay-Yourself-First Rate)
// 公式：资产投入 / 总收入
export const calculatePayYourselfFirstRate = (transactions: Transaction[]): number => {
  const totalIncome = calculateTotalIncome(transactions);
  const assetBuild = calculateAssetBuild(transactions);
  
  if (totalIncome === 0) return 0;
  
  return (assetBuild / totalIncome) * 100; // 返回百分比
};

// ========== 自由覆盖率 ==========

// 计算自由覆盖率 (Freedom Coverage)
// 公式：被动收入 / 硬支出（与财务自由率相同，但返回小数而非百分比）
export const calculateFreedomCoverage = (transactions: Transaction[]): number => {
  const passiveIncome = calculatePassiveIncome(transactions);
  const hardExpenses = calculateHardExpenses(transactions);
  
  if (hardExpenses === 0) return 0;
  
  return passiveIncome / hardExpenses; // 返回小数（如 1.5 表示 150%）
};

// ========== 资产相关计算 ==========

// 计算资产工资（所有资产的月度净现金流总和，需要转换为基础货币）
export async function calculateAssetSalary(
  assets: Asset[],
  baseCurrency: Currency
): Promise<number> {
  let total = 0;
  for (const asset of assets) {
    if (asset.currency === baseCurrency) {
      total += asset.monthlyCashflow;
    } else {
      const converted = await exchangeRateService.convert(
        asset.monthlyCashflow,
        asset.currency,
        baseCurrency
      );
      total += converted;
    }
  }
  return total;
}

// 计算负债吸血量（所有负债的月度利息总和，需要转换为基础货币）
export async function calculateDebtDrag(
  debts: Debt[],
  baseCurrency: Currency
): Promise<number> {
  let total = 0;
  for (const debt of debts) {
    if (debt.currency === baseCurrency) {
      total += debt.monthlyInterest;
    } else {
      const converted = await exchangeRateService.convert(
        debt.monthlyInterest,
        debt.currency,
        baseCurrency
      );
      total += converted;
    }
  }
  return total;
}

// ========== 按月份聚合计算 ==========

// 按月份获取交易
export const getTransactionsByMonth = (
  transactions: Transaction[],
  year: number,
  month: number
): Transaction[] => {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-31`;
  
  return transactions.filter(t => {
    return t.date >= startDate && t.date <= endDate;
  });
};

// 计算指定月份的财务指标
export interface MonthlyMetrics {
  month: string; // YYYY-MM
  activeIncome: number;
  passiveIncome: number;
  hardExpenses: number;
  flexExpenses: number;
  assetBuild: number;
  freedomRatio: number;
  safetyMargin: number;
  pyfRate: number;
}

export const calculateMonthlyMetrics = (
  transactions: Transaction[],
  year: number,
  month: number,
  pKeep: number = 1.0
): MonthlyMetrics => {
  const monthTransactions = getTransactionsByMonth(transactions, year, month);
  
  return {
    month: `${year}-${String(month).padStart(2, '0')}`,
    activeIncome: calculateActiveIncome(monthTransactions),
    passiveIncome: calculatePassiveIncome(monthTransactions),
    hardExpenses: calculateHardExpenses(monthTransactions),
    flexExpenses: calculateFlexExpenses(monthTransactions),
    assetBuild: calculateAssetBuild(monthTransactions),
    freedomRatio: calculateFreedomRatio(monthTransactions),
    safetyMargin: calculateSafetyMargin(monthTransactions, pKeep),
    pyfRate: calculatePayYourselfFirstRate(monthTransactions)
  };
};

// 严禁：永远不计算总资产、净资产、投资组合价值
// ❌ calculateNetWorth() { ... }
// ❌ calculateTotalAssets() { ... }
// ❌ calculatePortfolioValue() { ... }
