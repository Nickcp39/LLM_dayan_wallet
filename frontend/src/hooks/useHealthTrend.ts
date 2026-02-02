import { useState, useEffect } from 'react';
import { db } from '../db/database';
import {
  calculateHistoricalTrend,
  calculateFutureTrend,
  HealthTrendPoint
} from '../services/HealthTrendEngine';

export const useHealthTrend = (userId: string, months: number = 6) => {
  const [historicalPoints, setHistoricalPoints] = useState<HealthTrendPoint[]>([]);
  const [futurePoints, setFuturePoints] = useState<HealthTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTrend = async () => {
    try {
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('📊 开始加载健康趋势数据，userId:', userId, 'months:', months);
      
      const [transactions, assets, debts, emergencyFunds, pKeeps, userSettings, seedAssets] = await Promise.all([
        db.transactions.where('userId').equals(userId).toArray(),
        db.assets.where('userId').equals(userId).toArray(),
        db.debts.where('userId').equals(userId).toArray(),
        db.emergencyFund.where('userId').equals(userId).first(),
        db.pKeep.where('userId').equals(userId).first(),
        db.userSettings.where('userId').equals(userId).first(),
        db.seedAssets.where('userId').equals(userId).toArray()
      ]);

      console.log('📊 数据加载完成:', {
        transactions: transactions.length,
        assets: assets.length,
        debts: debts.length,
        emergencyFund: emergencyFunds ? '有' : '无',
        pKeep: pKeeps ? '有' : '无',
        userSettings: userSettings ? '有' : '无',
        seedAssets: seedAssets.length
      });

      const emergencyFund = emergencyFunds || null;
      const pKeep = pKeeps || null;
      const baseCurrency = userSettings?.baseCurrency || 'CNY';

      // 计算历史趋势
      console.log('📊 开始计算历史趋势...');
      const historical = await calculateHistoricalTrend(
        transactions,
        assets,
        debts,
        emergencyFund,
        pKeep,
        baseCurrency,
        months
      );
      console.log('📊 历史趋势计算完成，数据点数量:', historical.length);

      // 计算未来趋势（包含种子资产的预期补给包）
      console.log('📊 开始计算未来趋势...');
      const future = await calculateFutureTrend(
        transactions,
        assets,
        debts,
        emergencyFund,
        pKeep,
        baseCurrency,
        months,
        seedAssets
      );
      console.log('📊 未来趋势计算完成，数据点数量:', future.length);

      setHistoricalPoints(historical);
      setFuturePoints(future);
      
      console.log('📊 健康趋势数据已更新:', {
        historicalPoints: historical.length,
        futurePoints: future.length,
        totalPoints: historical.length + future.length
      });
    } catch (error) {
      console.error('❌ 加载健康趋势失败:', error);
      console.error('错误详情:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrend();

    // 监听数据库变化
    const interval = setInterval(() => {
      loadTrend();
    }, 2000); // 每2秒更新一次，更快响应修改

    return () => clearInterval(interval);
  }, [userId, months]);

  return { historicalPoints, futurePoints, loading, refresh: loadTrend };
};
