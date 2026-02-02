import { useState } from 'react';
import { useFinancialData } from '../hooks/useFinancialData';
import { formatCurrency } from '../utils/currency';

interface AssetCashFlowCardProps {
  userId: string;
}

const AssetCashFlowCard = ({ userId }: AssetCashFlowCardProps) => {
  const { assets, baseCurrency, assetSalary, loading } = useFinancialData(userId);
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  // 使用已经转换好的 assetSalary
  const totalAssetCashflow = assetSalary;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">资产现金流</h2>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {expanded ? '收起 ▲' : '展开 ▼'}
        </button>
      </div>

      {/* 总资产现金流 */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1">月度总现金流</div>
        <div className={`text-2xl font-bold ${totalAssetCashflow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {totalAssetCashflow >= 0 ? '+' : ''}{formatCurrency(totalAssetCashflow, baseCurrency)}/月
        </div>
      </div>

      {/* 展开显示明细 */}
      {expanded && (
        <div className="mt-4 pt-4 border-t">
          {assets.length > 0 ? (
            <div className="space-y-3">
              {assets.map((asset) => (
                <div key={asset.id} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium text-gray-800">{asset.name}</div>
                    <div className="text-xs text-gray-500">{asset.type}</div>
                  </div>
                  <div className={`font-medium ${asset.monthlyCashflow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {asset.monthlyCashflow >= 0 ? '+' : ''}
                    {formatCurrency(asset.monthlyCashflow, baseCurrency)}/月
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center">暂无资产记录</p>
          )}
        </div>
      )}
    </div>
  );
};

export default AssetCashFlowCard;
