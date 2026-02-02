import { Asset, EmergencyFund } from '../db/database';
import { exchangeRateService, Currency } from './ExchangeRateService';

/**
 * 计算可调配活动资产（需要转换为基础货币）
 * 
 * 包括：
 * 1. 现金（应急金中的可动用现金）
 * 2. 高流动性资产（货币基金、活期存款）
 * 3. 可快速变现资产（股票、债券、BTC等）的流动性折现值
 */
export async function calculateLiquidAssets(
  emergencyFund: EmergencyFund | null,
  assets: Asset[],
  baseCurrency: Currency
): Promise<number> {
  // 1. 现金（需要转换货币）
  let cash = emergencyFund?.cashReserve || 0;
  if (emergencyFund && emergencyFund.currency !== baseCurrency) {
    cash = await exchangeRateService.convert(
      cash,
      emergencyFund.currency,
      baseCurrency,
      new Date().toISOString().split('T')[0]
    );
  }

  // 2. 高流动性资产（需要转换货币）
  let highLiquidity = emergencyFund?.highLiquidityAssets || 0;
  if (emergencyFund && emergencyFund.currency !== baseCurrency) {
    highLiquidity = await exchangeRateService.convert(
      highLiquidity,
      emergencyFund.currency,
      baseCurrency,
      new Date().toISOString().split('T')[0]
    );
  }

  // 3. 可快速变现资产（股票、债券、BTC等，基于现金流计算）
  let quickAssets = 0;
  const quickAssetTypes = ['股票', '债券', 'BTC/加密货币', '黄金/贵金属'];
  
  for (const asset of assets) {
    if (quickAssetTypes.includes(asset.type)) {
      // 基于月度现金流计算可调配价值
      // 年化现金流 = 月度现金流 * 12
      // 可调配价值 = 年化现金流 * 倍数（例如10倍，相当于10年现金流现值）
      let monthlyCashflow = asset.monthlyCashflow;
      // 转换货币
      if (asset.currency !== baseCurrency) {
        monthlyCashflow = await exchangeRateService.convert(
          monthlyCashflow,
          asset.currency,
          baseCurrency,
          new Date().toISOString().split('T')[0]
        );
      }
      // 基于年化现金流的10倍计算可调配价值（流动性折现）
      const annualCashflow = monthlyCashflow * 12;
      quickAssets += annualCashflow * 10 * 0.8; // 10年现金流现值，再按80%折现
    }
  }

  return cash + highLiquidity + quickAssets;
}

/**
 * 获取可调配活动资产的详细分解（需要转换为基础货币）
 */
export async function getLiquidAssetsBreakdown(
  emergencyFund: EmergencyFund | null,
  assets: Asset[],
  baseCurrency: Currency
): Promise<{
  cash: number;
  highLiquidity: number;
  quickAssets: number;
  total: number;
}> {
  // 1. 现金（需要转换货币）
  let cash = emergencyFund?.cashReserve || 0;
  if (emergencyFund && emergencyFund.currency !== baseCurrency) {
    cash = await exchangeRateService.convert(
      cash,
      emergencyFund.currency,
      baseCurrency,
      new Date().toISOString().split('T')[0]
    );
  }

  // 2. 高流动性资产（需要转换货币）
  let highLiquidity = emergencyFund?.highLiquidityAssets || 0;
  if (emergencyFund && emergencyFund.currency !== baseCurrency) {
    highLiquidity = await exchangeRateService.convert(
      highLiquidity,
      emergencyFund.currency,
      baseCurrency,
      new Date().toISOString().split('T')[0]
    );
  }

  // 3. 可快速变现资产
  let quickAssets = 0;
  const quickAssetTypes = ['股票', '债券', 'BTC/加密货币', '黄金/贵金属'];
  
  for (const asset of assets) {
    if (quickAssetTypes.includes(asset.type)) {
      // 基于月度现金流计算可调配价值
      // 年化现金流 = 月度现金流 * 12
      // 可调配价值 = 年化现金流 * 倍数（例如10倍，相当于10年现金流现值）
      let monthlyCashflow = asset.monthlyCashflow;
      // 转换货币
      if (asset.currency !== baseCurrency) {
        monthlyCashflow = await exchangeRateService.convert(
          monthlyCashflow,
          asset.currency,
          baseCurrency,
          new Date().toISOString().split('T')[0]
        );
      }
      // 基于年化现金流的10倍计算可调配价值（流动性折现）
      const annualCashflow = monthlyCashflow * 12;
      quickAssets += annualCashflow * 10 * 0.8; // 10年现金流现值，再按80%折现
    }
  }

  return {
    cash,
    highLiquidity,
    quickAssets,
    total: cash + highLiquidity + quickAssets
  };
}
