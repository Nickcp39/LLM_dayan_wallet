import { Transaction, Asset, Debt, EmergencyFund, PKeep, SeedAsset } from '../db/database';
import { calculateHealthScore } from './HealthScoreEngine';
import {
  calculatePassiveIncome,
  calculateHardExpenses,
  calculateCashFlowGap,
  calculateRiskAdjustedMargin,
  calculateRunway,
  convertTransactionsToBaseCurrency
} from './CashFlowEngine';
import { Currency } from './ExchangeRateService';

export interface HealthTrendPoint {
  date: string; // YYYY-MM-DD
  score: number; // 0-100
  label: string; // 显示标签（如"1月"、"本周"）
  cashFlow?: number; // 现金流（可选，用于现金流图表）
  assetValue?: number; // 资产值（初始本金 + 累积现金流，用于资产变化图表）
}

/**
 * 计算历史健康值趋势
 * 基于历史交易数据，按月计算健康值
 */
export async function calculateHistoricalTrend(
  transactions: Transaction[],
  assets: Asset[],
  _debts: Debt[], // 暂时未使用，但保留在签名中以便未来扩展
  emergencyFund: EmergencyFund | null,
  _pKeep: PKeep | null, // 暂时未使用，但保留在签名中以便未来扩展
  baseCurrency: Currency,
  months: number = 6 // 计算最近N个月
): Promise<HealthTrendPoint[]> {
  const points: HealthTrendPoint[] = [];
  const now = new Date();
  
  // 根据时间范围决定数据点密度
  let step = 1; // 默认每月一个点
  if (months > 60) {
    // 10年：每年一个点
    step = 12;
  } else if (months > 12) {
    // 5年：每季度一个点
    step = 3;
  }
  
  // 获取初始本金（当前现金，转换为基础货币）
  let initialCapital = 0;
  if (emergencyFund) {
    if (emergencyFund.currency === baseCurrency) {
      initialCapital = emergencyFund.cashReserve;
    } else {
      // 需要转换货币
      const { exchangeRateService } = await import('./ExchangeRateService');
      initialCapital = await exchangeRateService.convert(
        emergencyFund.cashReserve,
        emergencyFund.currency,
        baseCurrency,
        now.toISOString().split('T')[0]
      );
    }
  }
  
  // 计算历史健康值
  // 先收集所有历史数据点，然后从当前时间点往回计算资产值
  const historicalDataPoints: Array<{ date: Date; cashFlow: number; score: number; label: string; monthStart: Date }> = [];
  
  for (let i = months - 1; i >= 0; i -= step) {
    const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const monthEnd = new Date(targetDate.getFullYear(), targetDate.getMonth() + step, 0);
    
    // 获取该时间段及之前的所有交易
    const periodTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date);
      return txDate <= monthEnd;
    });
    
    // 转换货币
    const convertedTransactions = await convertTransactionsToBaseCurrency(
      periodTransactions,
      baseCurrency
    );
    
    // 计算该时间段的指标
    const passiveIncome = calculatePassiveIncome(convertedTransactions);
    const hardExpenses = calculateHardExpenses(convertedTransactions);
    const cashFlowGap = calculateCashFlowGap(convertedTransactions);
    
    // 计算风险加权安全边际（使用当前资产和负债）
    const riskAdjustedMargin = await calculateRiskAdjustedMargin(
      convertedTransactions,
      assets,
      baseCurrency,
      _pKeep?.pKeep || 1.0
    );
    
    // 计算跑道（使用当前应急金）
    const runway = await calculateRunway(
      emergencyFund,
      convertedTransactions,
      assets,
      baseCurrency
    );
    
    const runwayValue = runway === Infinity || runway < 0 ? 12 : Math.min(runway, 12);
    
    // 计算健康值
    const score = calculateHealthScore(
      passiveIncome,
      hardExpenses,
      cashFlowGap,
      runwayValue,
      riskAdjustedMargin
    );
    
    // 计算现金流（被动收入 - 硬支出）
    const cashFlow = passiveIncome - hardExpenses;
    
    // 生成标签（根据时间范围）
    let periodLabel = '';
    if (months <= 12) {
      // 1年以内：显示月份
      periodLabel = `${targetDate.getMonth() + 1}月`;
    } else if (months <= 60) {
      // 5年以内：显示年份和季度
      const quarter = Math.floor(targetDate.getMonth() / 3) + 1;
      periodLabel = `${targetDate.getFullYear()}Q${quarter}`;
    } else {
      // 10年：显示年份
      periodLabel = `${targetDate.getFullYear()}年`;
    }
    
    historicalDataPoints.push({
      date: monthStart,
      cashFlow,
      score,
      label: periodLabel,
      monthStart
    });
  }
  
  // 计算资产值：从最早时间点开始，初始本金 + 累积现金流
  // 1. 先计算从最早时间点到现在的累积现金流总和
  let totalCumulativeCashFlow = 0;
  for (const point of historicalDataPoints) {
    totalCumulativeCashFlow += point.cashFlow * step;
  }
  
  // 2. 计算最早时间点的初始本金 = 当前现金 - 从最早到现在的累积现金流
  const earliestInitialCapital = initialCapital - totalCumulativeCashFlow;
  
  // 3. 从最早时间点开始，累积现金流计算资产值
  let cumulativeCashFlow = 0;
  for (const point of historicalDataPoints) {
    // 累积到该时间点的现金流
    cumulativeCashFlow += point.cashFlow * step;
    // 资产值 = 初始本金 + 累积现金流
    const assetValue = earliestInitialCapital + cumulativeCashFlow;
    
    points.push({
      date: point.monthStart.toISOString().split('T')[0],
      score: point.score,
      label: point.label,
      cashFlow: point.cashFlow,
      assetValue
    });
  }
  
  console.log('历史趋势计算完成:', {
    months,
    step,
    pointsCount: points.length,
    firstPoint: points[0],
    lastPoint: points[points.length - 1]
  });
  
  return points;
}

/**
 * 计算未来健康值预测
 * 基于周期性交易和趋势，预测未来N个月的健康值
 * 假设不失业（p_keep = 1.0）或使用用户设定的失业概率
 */
export async function calculateFutureTrend(
  transactions: Transaction[],
  assets: Asset[],
  _debts: Debt[], // 暂时未使用，但保留在签名中以便未来扩展
  emergencyFund: EmergencyFund | null,
  _pKeep: PKeep | null, // 假设不失业，不使用用户设定的p_keep
  baseCurrency: Currency,
  months: number = 6, // 预测未来N个月
  seedAssets: SeedAsset[] = [] // 种子资产列表（预期补给包）
): Promise<HealthTrendPoint[]> {
  const points: HealthTrendPoint[] = [];
  const now = new Date();
  
  // 获取周期性交易（用于预测）
  const recurringTransactions = transactions.filter(tx => tx.is_recurring || tx.recurring);
  
  // 计算当前健康值作为基准
  const currentTransactions = await convertTransactionsToBaseCurrency(transactions, baseCurrency);
  const currentPassiveIncome = calculatePassiveIncome(currentTransactions);
  const currentHardExpenses = calculateHardExpenses(currentTransactions);
  const currentCashFlowGap = calculateCashFlowGap(currentTransactions);
  
  // 假设不失业（p_keep = 1.0）进行预测
  const assumedPKeep = 1.0; // 未来预测假设不失业
  const currentRiskAdjustedMargin = await calculateRiskAdjustedMargin(
    currentTransactions,
    assets,
    baseCurrency,
    assumedPKeep
  );
  const currentRunway = await calculateRunway(
    emergencyFund,
    currentTransactions,
    assets,
    baseCurrency
  );
  const currentRunwayValue = currentRunway === Infinity || currentRunway < 0 ? 12 : Math.min(currentRunway, 12);
  
  // 计算周期性交易的月度影响（考虑周期频率）
  const calculateMonthlyAmount = (tx: Transaction): number => {
    const period = tx.recurringPeriod;
    if (!period) {
      // 如果没有设置周期频率，默认按每月处理（向后兼容）
      return tx.amount;
    }
    
    switch (period) {
      case 'monthly':
        return tx.amount; // 每月，直接使用
      case 'weekly':
        return tx.amount * 4.33; // 每周，转换为每月（平均每月4.33周）
      case 'yearly':
        return tx.amount / 12; // 每年，转换为每月
      default:
        return tx.amount;
    }
  };
  
  const monthlyRecurringIncome = recurringTransactions
    .filter(tx => tx.type === 'active_income' || tx.type === 'passive_income')
    .reduce((sum, tx) => sum + calculateMonthlyAmount(tx), 0);
  
  const monthlyRecurringExpenses = recurringTransactions
    .filter(tx => tx.type === 'hard_expense' || tx.type === 'flex_expense')
    .reduce((sum, tx) => sum + calculateMonthlyAmount(tx), 0);
  
  // 计算资产月度现金流增长（如果有资产）
  const assetMonthlyCashflow = assets.reduce((sum, asset) => {
    // 简化：假设资产现金流稳定
    return sum + asset.monthlyCashflow;
  }, 0);
  
  // 计算趋势（基于周期性交易的净影响）
  const monthlyNetImpact = monthlyRecurringIncome - monthlyRecurringExpenses;
  
  // 获取当前现金储备作为初始本金
  let currentCapital = 0;
  if (emergencyFund) {
    if (emergencyFund.currency === baseCurrency) {
      currentCapital = emergencyFund.cashReserve;
    } else {
      const { exchangeRateService } = await import('./ExchangeRateService');
      currentCapital = await exchangeRateService.convert(
        emergencyFund.cashReserve,
        emergencyFund.currency,
        baseCurrency,
        now.toISOString().split('T')[0]
      );
    }
  }
  
  // 累积预测现金流（从当前时间点开始累积）
  let cumulativeProjectedCashFlow = 0;
  
  // 根据时间范围决定数据点密度
  let step = 1; // 默认每月一个点
  if (months > 60) {
    // 10年：每年一个点
    step = 12;
  } else if (months > 12) {
    // 5年：每季度一个点
    step = 3;
  }
  
  // 预测未来健康值（基于周期性交易和资产现金流的累积影响，考虑种子资产的预期补给包）
  for (let i = step; i <= months; i += step) {
    const targetDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const monthStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const monthEnd = new Date(targetDate.getFullYear(), targetDate.getMonth() + step, 0);
    
    // 获取该月预期的种子资产变现（补给包）
    const monthSeedSales = seedAssets.filter(seed => {
      if (!seed.expectedSaleDate || !seed.expectedSaleAmount) return false;
      const saleDate = new Date(seed.expectedSaleDate);
      return saleDate >= monthStart && saleDate <= monthEnd;
    });
    
    // 计算该月种子资产变现的现金流影响（考虑概率）
    let seedSaleImpact = 0;
    for (const seed of monthSeedSales) {
      if (seed.expectedSaleAmount) {
        // 概率加权的预期变现金额
        const expectedAmount = seed.expectedSaleAmount * seed.confidence;
        // 简化：假设变现后增加被动收入（实际应该增加现金余额）
        seedSaleImpact += expectedAmount;
      }
    }
    
    // 累积预测：
    // 1. 被动收入：当前值 + 资产现金流累积 + 周期性被动收入（已转换为月度） + 种子资产变现（补给包）
    const projectedPassiveIncome = currentPassiveIncome + (assetMonthlyCashflow * i) + 
      (recurringTransactions.filter(tx => tx.type === 'passive_income').reduce((sum, tx) => sum + calculateMonthlyAmount(tx), 0) * i) +
      seedSaleImpact;
    
    // 2. 硬支出：当前值 + 周期性硬支出（已转换为月度）
    const projectedHardExpenses = currentHardExpenses + 
      (recurringTransactions.filter(tx => tx.type === 'hard_expense').reduce((sum, tx) => sum + calculateMonthlyAmount(tx), 0) * i);
    
    // 3. 现金流差额：累积影响 + 种子资产变现
    const projectedCashFlowGap = currentCashFlowGap + (monthlyNetImpact * i) + seedSaleImpact;
    
    // 4. 应急金：假设保持不变（简化）
    const projectedRunway = currentRunwayValue;
    
    // 5. 风险加权安全边际：假设不失业，所以使用当前值
    const projectedRiskAdjustedMargin = currentRiskAdjustedMargin;
    
    // 预测健康值
    const projectedScore = calculateHealthScore(
      projectedPassiveIncome,
      projectedHardExpenses,
      projectedCashFlowGap,
      projectedRunway,
      projectedRiskAdjustedMargin
    );
    
    // 预测现金流（被动收入 - 硬支出）
    const projectedCashFlow = projectedPassiveIncome - projectedHardExpenses;
    
    // 累积预测现金流（从当前时间点开始累积）
    cumulativeProjectedCashFlow += projectedCashFlow * step;
    
    // 预测资产值（当前本金 + 累积预测现金流）
    const projectedAssetValue = currentCapital + cumulativeProjectedCashFlow;
    
    // 生成标签（根据时间范围）
    let monthLabel = '';
    if (months <= 12) {
      // 1年以内：显示月份
      monthLabel = `${targetDate.getMonth() + 1}月`;
    } else if (months <= 60) {
      // 5年以内：显示年份和季度
      const quarter = Math.floor(targetDate.getMonth() / 3) + 1;
      monthLabel = `${targetDate.getFullYear()}Q${quarter}`;
    } else {
      // 10年：显示年份
      monthLabel = `${targetDate.getFullYear()}年`;
    }
    
    points.push({
      date: targetDate.toISOString().split('T')[0],
      score: Math.max(0, Math.min(100, projectedScore)),
      label: monthLabel,
      cashFlow: projectedCashFlow,
      assetValue: projectedAssetValue
    });
  }
  
  console.log('未来趋势计算完成:', {
    months,
    step,
    pointsCount: points.length,
    firstPoint: points[0],
    lastPoint: points[points.length - 1]
  });
  
  return points;
}

/**
 * 计算趋势方向（上升/下降/平稳）
 */
export function getTrendDirection(
  historicalPoints: HealthTrendPoint[],
  futurePoints: HealthTrendPoint[]
): 'up' | 'down' | 'stable' {
  if (historicalPoints.length < 2 && futurePoints.length < 2) {
    return 'stable';
  }
  
  // 计算历史趋势
  let historicalTrend = 0;
  if (historicalPoints.length >= 2) {
    const first = historicalPoints[0].score;
    const last = historicalPoints[historicalPoints.length - 1].score;
    historicalTrend = last - first;
  }
  
  // 计算未来趋势
  let futureTrend = 0;
  if (futurePoints.length >= 2) {
    const first = futurePoints[0].score;
    const last = futurePoints[futurePoints.length - 1].score;
    futureTrend = last - first;
  }
  
  // 综合判断
  const totalTrend = historicalTrend + futureTrend;
  
  if (totalTrend > 5) return 'up';
  if (totalTrend < -5) return 'down';
  return 'stable';
}
