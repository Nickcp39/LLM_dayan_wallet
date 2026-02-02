import { useState } from 'react';
import { useFinancialData } from '../hooks/useFinancialData';
import { formatCurrency } from '../utils/currency';

interface DebtDrainCardProps {
  userId: string;
}

const DebtDrainCard = ({ userId }: DebtDrainCardProps) => {
  const { debts, baseCurrency, debtDrag, loading } = useFinancialData(userId);
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  // 使用已经转换好的 debtDrag
  const totalDebtInterest = debtDrag;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">负债消耗</h2>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {expanded ? '收起 ▲' : '展开 ▼'}
        </button>
      </div>

      {/* 总负债利息 */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1">月度总利息</div>
        <div className="text-2xl font-bold text-red-600">
          -{formatCurrency(totalDebtInterest, baseCurrency)}/月
        </div>
      </div>

      {/* 展开显示明细 */}
      {expanded && (
        <div className="mt-4 pt-4 border-t">
          {debts.length > 0 ? (
            <div className="space-y-3">
              {debts.map((debt) => (
                <div key={debt.id} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium text-gray-800">{debt.name}</div>
                    <div className="text-xs text-gray-500">{debt.type}</div>
                  </div>
                  <div className="font-medium text-red-600">
                    -{formatCurrency(debt.monthlyInterest, baseCurrency)}/月
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center">暂无负债记录</p>
          )}
        </div>
      )}
    </div>
  );
};

export default DebtDrainCard;
