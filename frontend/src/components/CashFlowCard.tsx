import { useState } from 'react';
import { useFinancialData } from '../hooks/useFinancialData';
import { formatCurrency } from '../utils/currency';

interface CashFlowCardProps {
  userId: string;
}

const CashFlowCard = ({ userId }: CashFlowCardProps) => {
  const {
    activeIncome,
    passiveIncome,
    hardExpenses,
    flexExpenses,
    transactions,
    baseCurrency,
    loading
  } = useFinancialData(userId);

  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  const totalIncome = activeIncome + passiveIncome;
  const totalExpenses = hardExpenses + flexExpenses;
  const netCashFlow = totalIncome - totalExpenses;

  // 收入明细
  const incomeTransactions = transactions.filter(
    t => t.type === 'active_income' || t.type === 'passive_income'
  );

  // 支出明细
  const expenseTransactions = transactions.filter(
    t => t.type === 'hard_expense' || t.type === 'flex_expense'
  );

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">现金流</h2>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {expanded ? '收起 ▲' : '展开 ▼'}
        </button>
      </div>

      {/* 汇总显示 */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-xs text-gray-500 mb-1">收入</div>
          <div className="text-xl font-bold text-green-600">
            {formatCurrency(totalIncome, baseCurrency)}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500 mb-1">支出</div>
          <div className="text-xl font-bold text-red-600">
            {formatCurrency(totalExpenses, baseCurrency)}
          </div>
        </div>
      </div>

      {/* 净现金流 */}
      <div className="pt-4 border-t">
        <div className="text-xs text-gray-500 mb-1">净现金流</div>
        <div className={`text-2xl font-bold ${netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {netCashFlow >= 0 ? '+' : ''}{formatCurrency(netCashFlow, baseCurrency)}
        </div>
      </div>

      {/* 展开显示明细 */}
      {expanded && (
        <div className="mt-6 space-y-4">
          {/* 收入明细 */}
          {incomeTransactions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">收入明细</h3>
              <div className="space-y-2">
                {incomeTransactions
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((tx) => (
                    <div key={tx.id} className="flex justify-between items-center text-sm">
                      <div className="flex-1">
                        <span className="text-gray-600">{tx.category}</span>
                        {tx.note && (
                          <span className="text-xs text-gray-400 ml-2">- {tx.note}</span>
                        )}
                      </div>
                      <span className="font-medium text-green-600">
                        +{formatCurrency(tx.amount, tx.currency)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 支出明细 */}
          {expenseTransactions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">支出明细</h3>
              <div className="space-y-2">
                {expenseTransactions
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((tx) => (
                    <div key={tx.id} className="flex justify-between items-center text-sm">
                      <div className="flex-1">
                        <span className="text-gray-600">{tx.category}</span>
                        {tx.note && (
                          <span className="text-xs text-gray-400 ml-2">- {tx.note}</span>
                        )}
                      </div>
                      <span className="font-medium text-red-600">
                        -{formatCurrency(tx.amount, tx.currency)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {incomeTransactions.length === 0 && expenseTransactions.length === 0 && (
            <p className="text-sm text-gray-500 text-center">暂无记录</p>
          )}
        </div>
      )}
    </div>
  );
};

export default CashFlowCard;
