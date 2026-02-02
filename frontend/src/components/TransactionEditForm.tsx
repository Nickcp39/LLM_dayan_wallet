import { useState } from 'react';
import { db, Transaction } from '../db/database';
import SyncService from '../services/SyncService';
import {
  INCOME_CATEGORIES,
  HARD_EXPENSE_CATEGORIES,
  FLEX_EXPENSE_CATEGORIES
} from '../constants/categories';

interface TransactionEditFormProps {
  transaction: Transaction;
  userId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const TransactionEditForm = ({ transaction, userId, onClose, onSuccess }: TransactionEditFormProps) => {
  const [category, setCategory] = useState(transaction.category);
  const [amount, setAmount] = useState(transaction.amount.toString());
  const [currency, setCurrency] = useState<'USD' | 'CNY'>(transaction.currency);
  const [date, setDate] = useState(transaction.date);
  const [note, setNote] = useState(transaction.note || '');
  const [isRecurring, setIsRecurring] = useState(transaction.is_recurring || false);
  const [recurringPeriod, setRecurringPeriod] = useState<'monthly' | 'weekly' | 'yearly' | null>(
    transaction.recurringPeriod || null
  );
  const [error, setError] = useState('');

  // 判断是收入还是支出
  const isIncome = transaction.type === 'active_income' || transaction.type === 'passive_income';

  // 获取分类选项
  const getCategories = (): string[] => {
    if (isIncome) {
      return [...INCOME_CATEGORIES];
    } else {
      return [...HARD_EXPENSE_CATEGORIES, ...FLEX_EXPENSE_CATEGORIES];
    }
  };

  // 判断是否需要备注
  const needsNote = (): boolean => {
    const noteCategories = [
      '订阅会员',
      '其他收入',
      '其他硬支出',
      '其他软支出'
    ];
    return noteCategories.includes(category);
  };

  // 处理数据库错误
  const handleDatabaseError = (err: unknown): string => {
    console.error('Database error:', err);
    if (err instanceof Error) {
      if (err.message.includes('object stores was not found') || err.message.includes('NotFoundError')) {
        return '数据库未正确初始化，请刷新页面重试';
      }
      return `保存失败: ${err.message}`;
    }
    return '保存失败，请重试';
  };

  // 提交表单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!category.trim()) {
      setError('请选择分类');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('请输入有效的金额（必须大于0）');
      return;
    }

    if (!date) {
      setError('请选择日期');
      return;
    }

    // 如果是周期性，必须选择周期频率
    if (isRecurring && !recurringPeriod) {
      setError('请选择周期频率（每月/每周/每年）');
      return;
    }

    try {
      if (!transaction.id) {
        setError('交易ID不存在');
        return;
      }

      const updatedTransaction: Transaction = {
        ...transaction,
        category: category.trim(),
        amount: amountNum,
        currency,
        date,
        note: note.trim() || undefined,
        is_recurring: isRecurring,
        recurring: isRecurring,
        recurringPeriod: isRecurring && recurringPeriod ? recurringPeriod : undefined,
        updatedAt: Date.now()
      };

      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      if (transaction.id) {
        await db.transactions.update(transaction.id, updatedTransaction);
        console.log('交易已更新到本地数据库，ID:', transaction.id, updatedTransaction);
        
        // 验证更新是否成功
        const saved = await db.transactions.get(transaction.id);
        if (!saved) {
          throw new Error('更新失败：数据未写入数据库');
        }
      } else {
        throw new Error('无法更新：交易记录缺少ID');
      }
      
      // 自动同步到云端
      try {
        const syncService = new SyncService(userId);
        await syncService.sync();
      } catch (syncError) {
        console.warn('自动同步失败，请稍后手动同步:', syncError);
      }
      
      onSuccess();
      onClose();
    } catch (err) {
      setError(handleDatabaseError(err));
    }
  };

  const amountSign = isIncome ? '+' : '-';
  const categories = getCategories();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-800 mb-4">编辑交易</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-gray-600 mb-4 p-2 bg-blue-50 rounded">
            类型：{isIncome ? '收入' : '支出'} · {transaction.type === 'active_income' ? '主动收入' : 
            transaction.type === 'passive_income' ? '被动收入' :
            transaction.type === 'hard_expense' ? '硬支出' :
            transaction.type === 'flex_expense' ? '软支出' : '资产购入'}
          </div>

          {/* 分类 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              分类 <span className="text-red-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setNote('');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">请选择分类</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* 金额 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              金额 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <div className="flex items-center px-3 bg-gray-100 border border-gray-300 rounded-l-md">
                <span className="text-lg font-semibold text-gray-700">{amountSign}</span>
              </div>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0.01"
                className="flex-1 px-3 py-2 border border-gray-300 border-l-0 rounded-r-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'CNY')}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="CNY">人民币 (CNY)</option>
                <option value="USD">美元 (USD)</option>
              </select>
            </div>
          </div>

          {/* 日期 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              日期 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* 周期性选择 */}
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => {
                  setIsRecurring(e.target.checked);
                  if (!e.target.checked) {
                    setRecurringPeriod(null);
                  }
                }}
                className="w-4 h-4"
              />
              <span className="text-sm font-medium text-gray-700">周期性交易</span>
            </label>
          </div>

          {/* 周期频率（仅周期性显示） */}
          {isRecurring && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                周期频率 <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRecurringPeriod('monthly')}
                  className={`px-4 py-2 border rounded-md ${
                    recurringPeriod === 'monthly'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  每月
                </button>
                <button
                  type="button"
                  onClick={() => setRecurringPeriod('weekly')}
                  className={`px-4 py-2 border rounded-md ${
                    recurringPeriod === 'weekly'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  每周
                </button>
                <button
                  type="button"
                  onClick={() => setRecurringPeriod('yearly')}
                  className={`px-4 py-2 border rounded-md ${
                    recurringPeriod === 'yearly'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  每年
                </button>
              </div>
            </div>
          )}

          {/* 备注 */}
          {category && needsNote() && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                备注 <span className="text-gray-500 text-xs">（可选）</span>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：Netflix、Spotify"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {error && <div className="text-red-600 text-sm">{error}</div>}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionEditForm;
