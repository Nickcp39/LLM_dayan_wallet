import { useState, useEffect } from 'react';
import { db, Transaction, Asset, Debt, EmergencyFund, PKeep, UserSettings } from '../db/database';
import {
  calculateActiveIncome,
  calculatePassiveIncome,
  calculateHardExpenses,
  calculateFlexExpenses,
  calculateAssetBuild,
  calculateTotalIncome,
  calculateTotalExpenses,
  calculateFreedomRatio,
  calculateCashFlowGap,
  calculateRiskAdjustedIncome,
  calculateSafetyMargin,
  calculateRiskAdjustedMargin,
  calculateRunway,
  calculatePayYourselfFirstRate,
  calculateAssetSalary,
  calculateDebtDrag,
  convertTransactionsToBaseCurrency
} from '../services/CashFlowEngine';
import { Currency } from '../services/ExchangeRateService';

interface FinancialData {
  transactions: Transaction[];
  assets: Asset[];
  debts: Debt[];
  emergencyFund: EmergencyFund | null;
  pKeep: PKeep | null;
  userSettings: UserSettings | null;
  baseCurrency: Currency;
  // 基础现金流
  activeIncome: number;
  passiveIncome: number;
  hardExpenses: number;
  flexExpenses: number;
  assetBuild: number;
  totalIncome: number;
  totalExpenses: number;
  // 核心指标
  freedomRatio: number;
  cashFlowGap: number;
  // 风险指标
  riskAdjustedIncome: number;
  safetyMargin: number;
  riskAdjustedMargin: number;
  runway: number;
  // 行为指标
  pyfRate: number;
  assetSalary: number;
  debtDrag: number;
}

export const useFinancialData = (userId: string) => {
  const [data, setData] = useState<FinancialData>({
    transactions: [],
    assets: [],
    debts: [],
    emergencyFund: null,
    pKeep: null,
    userSettings: null,
    baseCurrency: 'CNY',
    activeIncome: 0,
    passiveIncome: 0,
    hardExpenses: 0,
    flexExpenses: 0,
    assetBuild: 0,
    totalIncome: 0,
    totalExpenses: 0,
    freedomRatio: 0,
    cashFlowGap: 0,
    riskAdjustedIncome: 0,
    safetyMargin: 0,
    riskAdjustedMargin: 0,
    runway: 0,
    pyfRate: 0,
    assetSalary: 0,
    debtDrag: 0
  });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      // 加载所有数据
      const [transactions, assets, debts, emergencyFunds, pKeeps, userSettings] = await Promise.all([
        db.transactions.where('userId').equals(userId).toArray(),
        db.assets.where('userId').equals(userId).toArray(),
        db.debts.where('userId').equals(userId).toArray(),
        db.emergencyFund.where('userId').equals(userId).first(),
        db.pKeep.where('userId').equals(userId).first(),
        db.userSettings.where('userId').equals(userId).first()
      ]);
      
      console.log(`📊 加载财务数据 - userId: ${userId}, 交易记录: ${transactions.length} 条`);

      const emergencyFund = emergencyFunds || null;
      const pKeep = pKeeps || null;
      const settings = userSettings || null;
      const baseCurrency: Currency = settings?.baseCurrency || 'CNY';
      const pKeepValue = pKeep?.pKeep || 1.0;

      // 转换所有交易为基础货币
      const convertedTransactions = await convertTransactionsToBaseCurrency(transactions, baseCurrency);

      // 基础现金流计算（使用转换后的交易）
      const activeIncome = calculateActiveIncome(convertedTransactions);
      const passiveIncome = calculatePassiveIncome(convertedTransactions);
      const hardExpenses = calculateHardExpenses(convertedTransactions);
      const flexExpenses = calculateFlexExpenses(convertedTransactions);
      const assetBuild = calculateAssetBuild(convertedTransactions);
      const totalIncome = calculateTotalIncome(convertedTransactions);
      const totalExpenses = calculateTotalExpenses(convertedTransactions);

      // 核心指标
      const freedomRatio = calculateFreedomRatio(convertedTransactions);
      const cashFlowGap = calculateCashFlowGap(convertedTransactions);

      // 风险指标
      const riskAdjustedIncome = calculateRiskAdjustedIncome(convertedTransactions, pKeepValue);
      const safetyMargin = calculateSafetyMargin(convertedTransactions, pKeepValue);
      const riskAdjustedMargin = await calculateRiskAdjustedMargin(convertedTransactions, assets, baseCurrency, pKeepValue);
      const runway = await calculateRunway(emergencyFund, convertedTransactions, assets, baseCurrency);

      // 行为指标
      const pyfRate = calculatePayYourselfFirstRate(convertedTransactions);
      const assetSalary = await calculateAssetSalary(assets, baseCurrency);
      const debtDrag = await calculateDebtDrag(debts, baseCurrency);

      setData({
        transactions,
        assets,
        debts,
        emergencyFund,
        pKeep,
        userSettings: settings,
        baseCurrency,
        activeIncome,
        passiveIncome,
        hardExpenses,
        flexExpenses,
        assetBuild,
        totalIncome,
        totalExpenses,
        freedomRatio,
        cashFlowGap,
        riskAdjustedIncome,
        safetyMargin,
        riskAdjustedMargin,
        runway,
        pyfRate,
        assetSalary,
        debtDrag
      });
    } catch (error) {
      console.error('Failed to load financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // 监听数据库变化
    const interval = setInterval(() => {
      loadData();
    }, 1000);

    return () => clearInterval(interval);
  }, [userId]);

  return { ...data, loading, refresh: loadData };
};
