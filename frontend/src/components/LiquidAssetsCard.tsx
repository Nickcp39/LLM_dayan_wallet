import { useState, useEffect } from 'react';
import { useFinancialData } from '../hooks/useFinancialData';
import { calculateLiquidAssets, getLiquidAssetsBreakdown } from '../services/LiquidAssetsEngine';
import { formatCurrency } from '../utils/currency';

interface LiquidAssetsCardProps {
  userId: string;
}

const LiquidAssetsCard = ({ userId }: LiquidAssetsCardProps) => {
  const { emergencyFund, assets, baseCurrency, loading } = useFinancialData(userId);
  const [expanded, setExpanded] = useState(false);
  const [liquidAssets, setLiquidAssets] = useState(0);
  const [breakdown, setBreakdown] = useState({
    cash: 0,
    highLiquidity: 0,
    quickAssets: 0,
    total: 0
  });

  useEffect(() => {
    if (!loading) {
      calculateLiquidAssets(emergencyFund, assets, baseCurrency).then(setLiquidAssets);
      getLiquidAssetsBreakdown(emergencyFund, assets, baseCurrency).then(setBreakdown);
    }
  }, [emergencyFund, assets, baseCurrency, loading]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">可调配活动资产</h2>
        {breakdown.total > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {expanded ? '收起' : '详情'}
          </button>
        )}
      </div>

      {/* 总金额 */}
      <div className="text-center mb-4">
        <div className="text-3xl font-bold text-blue-600 mb-1">
          {formatCurrency(liquidAssets, baseCurrency)}
        </div>
        <div className="text-sm text-gray-500">可转换</div>
      </div>

      {/* 详细分解（展开时显示） */}
      {expanded && breakdown.total > 0 && (
        <div className="mt-4 pt-4 border-t space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">现金</span>
            <span className="font-medium">{formatCurrency(breakdown.cash, baseCurrency)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">高流动性资产</span>
            <span className="font-medium">{formatCurrency(breakdown.highLiquidity, baseCurrency)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">可快速变现资产</span>
            <span className="font-medium">{formatCurrency(breakdown.quickAssets, baseCurrency)}</span>
          </div>
        </div>
      )}

      {breakdown.total === 0 && (
        <p className="text-sm text-gray-500 text-center">暂无可调配活动资产</p>
      )}
    </div>
  );
};

export default LiquidAssetsCard;
