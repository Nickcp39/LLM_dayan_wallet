import { useState, useEffect } from 'react';
import { db, Transaction, TransactionType, getUserSettings } from '../db/database';
import SyncService from '../services/SyncService';
import {
  INCOME_CATEGORIES,
  HARD_EXPENSE_CATEGORIES,
  FLEX_EXPENSE_CATEGORIES
} from '../constants/categories';

interface TransactionFormProps {
  userId: string;
  direction: 'income' | 'expense';
  frequency: 'one-time' | 'recurring';
  onSuccess: () => void;
  onClose: () => void;
  onBack: () => void;
}

const TransactionForm = ({ userId, direction, frequency, onSuccess, onClose, onBack }: TransactionFormProps) => {
  // 获取今天的日期字符串
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'CNY'>('CNY');
  const [date, setDate] = useState(getTodayDate());
  const [note, setNote] = useState('');
  const [recurringPeriod, setRecurringPeriod] = useState<'monthly' | 'weekly' | 'yearly' | null>(null);
  const [error, setError] = useState('');

  // 从用户设置加载默认货币，并重置日期为今天
  useEffect(() => {
    const loadUserSettings = async () => {
      try {
        const settings = await getUserSettings(userId);
        if (settings?.baseCurrency) {
          setCurrency(settings.baseCurrency);
        }
        const today = getTodayDate();
        setDate(today);
      } catch (error) {
        console.error('Failed to load user settings:', error);
      }
    };
    loadUserSettings();
  }, [userId]);

  // 获取分类选项（根据收入/支出严格分开）
  const getCategories = (): string[] => {
    if (direction === 'income') {
      // 收入选项：只显示收入分类
      return [...INCOME_CATEGORIES];
    } else {
      // 支出选项：只显示支出分类（硬支出 + 软支出）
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

  // 确定交易类型
  const getTransactionType = (): TransactionType | null => {
    if (direction === 'income') {
      // 收入：前4个是主动收入，后面是被动收入
      const activeIncomeCategories = ['工资', '兼职', '自雇收入', '业务收入'];
      if (activeIncomeCategories.includes(category)) {
        return 'active_income';
      }
      return 'passive_income';
    } else {
      // 支出：硬支出或软支出
      if (HARD_EXPENSE_CATEGORIES.includes(category as any)) {
        return 'hard_expense';
      }
      if (FLEX_EXPENSE_CATEGORIES.includes(category as any)) {
        return 'flex_expense';
      }
    }
    return null;
  };

  // 处理数据库错误
  const handleDatabaseError = (err: unknown): string => {
    console.error('Database error:', err);
    if (err instanceof Error) {
      if (err.message.includes('object stores was not found') || err.message.includes('NotFoundError')) {
        return '数据库未正确初始化，请刷新页面重试';
      }
      if (err.message.includes('DatabaseClosedError') || err.message.includes('database is closed')) {
        return '数据库连接已关闭，请刷新页面重试';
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

    const transactionType = getTransactionType();
    if (!transactionType) {
      setError('无法确定交易类型');
      return;
    }

    // 如果是周期性，必须选择周期频率
    if (frequency === 'recurring' && !recurringPeriod) {
      setError('请选择周期频率（每月/每周/每年）');
      return;
    }

    try {
      const transaction: Transaction = {
        userId,
        type: transactionType,
        category: category.trim(),
        amount: amountNum,
        currency,
        date,
        updatedAt: Date.now(),
        is_recurring: frequency === 'recurring',
        recurring: frequency === 'recurring',
        recurringPeriod: frequency === 'recurring' && recurringPeriod ? recurringPeriod : undefined,
        activityType: 'operating',
        note: note.trim() || undefined
      };

      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('准备保存交易，userId:', userId, 'transaction:', transaction);
      
      const savedId = await db.transactions.add(transaction);
      console.log('✅ 交易已保存到本地数据库，ID:', savedId);
      
      // 立即验证保存是否成功（使用userId查询）
      const saved = await db.transactions.get(savedId);
      if (!saved) {
        throw new Error('保存失败：数据未写入数据库');
      }
      console.log('✅ 验证保存成功，数据:', saved);
      
      // 再次验证：通过userId查询，确保数据能被正确读取
      const allUserTransactions = await db.transactions
        .where('userId')
        .equals(userId)
        .toArray();
      console.log(`✅ 用户 ${userId} 共有 ${allUserTransactions.length} 条交易记录`);
      
      // 验证刚保存的数据是否在查询结果中
      const found = allUserTransactions.find(t => t.id === savedId);
      if (!found) {
        console.error('⚠️ 警告：刚保存的数据无法通过userId查询到！');
        console.error('保存的数据:', saved);
        console.error('查询到的所有数据:', allUserTransactions);
      } else {
        console.log('✅ 数据持久化验证通过：可以通过userId查询到刚保存的数据');
      }
      
      // 自动同步到云端
      try {
        const syncService = new SyncService(userId);
        await syncService.sync();
        console.log('数据已同步到云端');
      } catch (syncError) {
        console.warn('自动同步失败，请稍后手动同步:', syncError);
      }
      
      onSuccess();
      onClose();
    } catch (err) {
      setError(handleDatabaseError(err));
    }
  };

  const amountSign = direction === 'income' ? '+' : '-';
  const categories = getCategories();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          {direction === 'income' ? '收入' : '支出'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-gray-600 mb-4 p-2 bg-blue-50 rounded">
            {frequency === 'recurring' 
              ? '周期性：改变失血/补血速度（压力持续）'
              : '一次性：改变现金余额（压力瞬时脉冲）'}
          </div>

          {/* 周期频率（仅周期性显示） */}
          {frequency === 'recurring' && (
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
            <p className="text-xs text-gray-500 mt-1">
              {direction === 'income' 
                ? '收入分类：工资、股息、租金收入等'
                : '支出分类：房租、水电、日常消费等'}
            </p>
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
            <p className="text-xs text-gray-500 mt-1">
              {direction === 'income' ? '收入金额（正数）' : '支出金额（正数，会自动添加负号）'}
            </p>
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
              onClick={onBack}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              上一步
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

export default TransactionForm;
