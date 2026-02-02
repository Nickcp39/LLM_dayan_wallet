import { useState, useEffect } from 'react';
import { db, Transaction, SeedAsset, EmergencyFund, getUserSettings } from '../db/database';
import SyncService from '../services/SyncService';
import { ASSET_TYPES } from '../constants/categories';
import TransactionForm from './TransactionForm';

interface QuickAddFormProps {
  userId: string;
  onClose: () => void;
  onSuccess: () => void;
}

type TransactionDirection = 'income' | 'expense' | null; // 收入或支出
type FrequencyType = 'one-time' | 'recurring' | null;
type ActionType = 'consumption' | 'investment' | 'asset' | null;

const QuickAddForm = ({ userId, onClose, onSuccess }: QuickAddFormProps) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [actionType, setActionType] = useState<ActionType>(null); // 消费/投资/资产
  const [direction, setDirection] = useState<TransactionDirection>(null); // 收入或支出
  const [frequency, setFrequency] = useState<FrequencyType>(null);
  
  // 获取今天的日期字符串
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  // 投资字段
  const [investmentName, setInvestmentName] = useState('');
  const [investmentType, setInvestmentType] = useState('');
  const [investmentCost, setInvestmentCost] = useState('');
  const [hasSalePlan, setHasSalePlan] = useState(false);
  const [saleDate, setSaleDate] = useState(getTodayDate());
  const [saleAmount, setSaleAmount] = useState('');
  const [saleConfidence, setSaleConfidence] = useState('1.0');
  const [currency, setCurrency] = useState<'USD' | 'CNY'>('CNY');
  const [date, setDate] = useState(getTodayDate());
  const [note, setNote] = useState('');
  const [recurringPeriod, setRecurringPeriod] = useState<'monthly' | 'weekly' | 'yearly' | null>(null);
  
  // 资产字段（登记/卖出）
  const [assetAction, setAssetAction] = useState<'register' | 'sell'>('register');
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [changeDate, setChangeDate] = useState(getTodayDate());
  const [annualChangePercent, setAnnualChangePercent] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [sellDate, setSellDate] = useState(getTodayDate());
  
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
        setSaleDate(today);
        setChangeDate(today);
        setSellDate(today);
      } catch (error) {
        console.error('Failed to load user settings:', error);
      }
    };
    loadUserSettings();
  }, [userId]);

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

  // 第一步：选择类型（消费/投资/资产）
  const handleStep1Submit = (selectedAction: ActionType) => {
    setActionType(selectedAction);
    if (selectedAction === 'consumption') {
      // 消费：需要选择收入/支出
      setStep(2);
    } else if (selectedAction === 'investment' || selectedAction === 'asset') {
      // 投资/资产：直接进入第二步（选择频率或操作）
      setStep(2);
    }
  };

  // 第二步：选择频率（消费/投资）或选择操作（资产）
  const handleStep2Submit = (selected: FrequencyType | 'register' | 'sell') => {
    if (actionType === 'asset') {
      // 资产：选择登记/卖出
      setAssetAction(selected as 'register' | 'sell');
    } else if (actionType === 'consumption') {
      // 消费：选择频率
      setFrequency(selected as FrequencyType);
    } else if (actionType === 'investment') {
      // 投资：选择频率
      setFrequency(selected as FrequencyType);
    }
    setStep(3);
  };

  // 消费：选择收入或支出
  const handleDirectionSelect = (selectedDirection: TransactionDirection) => {
    setDirection(selectedDirection);
    setStep(2); // 进入选择频率
  };

  // 保存投资
  const handleInvestmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!investmentName.trim()) {
      setError('请输入投资名称');
      return;
    }

    const costNum = parseFloat(investmentCost);
    if (isNaN(costNum) || costNum <= 0) {
      setError('请输入有效的投资金额（必须大于0）');
      return;
    }

    // 如果是周期性，必须选择周期频率
    if (frequency === 'recurring' && !recurringPeriod) {
      setError('请选择周期频率（每月/每周/每年）');
      return;
    }

    if (hasSalePlan) {
      if (!saleDate) {
        setError('请选择预期卖出日期');
        return;
      }
      const saleAmountNum = parseFloat(saleAmount);
      if (isNaN(saleAmountNum) || saleAmountNum <= 0) {
        setError('请输入有效的预期卖出金额');
        return;
      }
      const confidenceNum = parseFloat(saleConfidence);
      if (isNaN(confidenceNum) || confidenceNum < 0 || confidenceNum > 1) {
        setError('变现概率必须在 0.0 到 1.0 之间');
        return;
      }
    }

    try {
      const investmentTransaction: Transaction = {
        userId,
        type: 'asset_build',
        category: investmentType || '其他投资',
        amount: costNum,
        currency,
        date,
        updatedAt: Date.now(),
        is_recurring: frequency === 'recurring',
        recurring: frequency === 'recurring',
        recurringPeriod: frequency === 'recurring' && recurringPeriod ? recurringPeriod : undefined,
        activityType: 'investing',
        note: `投资: ${investmentName.trim()}`
      };
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('准备保存投资交易，userId:', userId, 'transaction:', investmentTransaction);
      
      const savedId = await db.transactions.add(investmentTransaction);
      console.log('✅ 投资交易已保存到本地数据库，ID:', savedId);
      
      // 验证保存是否成功
      const saved = await db.transactions.get(savedId);
      if (!saved) {
        throw new Error('保存失败：数据未写入数据库');
      }
      console.log('✅ 验证保存成功，数据:', saved);
      
      // 再次验证：通过userId查询
      const allUserTransactions = await db.transactions
        .where('userId')
        .equals(userId)
        .toArray();
      console.log(`✅ 用户 ${userId} 共有 ${allUserTransactions.length} 条交易记录`);

      if (hasSalePlan) {
        const seedAsset: SeedAsset = {
          userId,
          name: investmentName.trim(),
          type: investmentType || '其他投资',
          initialCost: costNum,
          currency,
          expectedSaleDate: saleDate,
          expectedSaleAmount: parseFloat(saleAmount),
          expectedSaleCurrency: currency,
          confidence: parseFloat(saleConfidence),
          note: note.trim() || undefined,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        await db.seedAssets.add(seedAsset);
      }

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

  // 保存资产（登记/卖出）
  const handleAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (assetAction === 'register') {
      if (!changeDate) {
        setError('请选择时间');
        return;
      }

      const percentNum = parseFloat(annualChangePercent);
      if (isNaN(percentNum)) {
        setError('请输入有效的年化百分比');
        return;
      }

      try {
        const changeDateObj = new Date(changeDate);
        const now = new Date();
        const yearsDiff = (changeDateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 365);
        
        let expectedAmount: number | undefined = undefined;
        if (assetValue) {
          const valueNum = parseFloat(assetValue);
          if (!isNaN(valueNum) && valueNum > 0) {
            expectedAmount = valueNum * Math.pow(1 + percentNum / 100, yearsDiff);
          }
        }

        const seedAsset: SeedAsset = {
          userId,
          name: assetName.trim() || '未命名资产',
          type: assetType || '其他资产',
          initialCost: assetValue ? parseFloat(assetValue) : 0,
          currency,
          expectedSaleDate: changeDate,
          expectedSaleAmount: expectedAmount,
          expectedSaleCurrency: currency,
          confidence: 1.0,
          note: note.trim() || undefined,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        
        await db.seedAssets.add(seedAsset);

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
    } else {
      const sellAmountNum = parseFloat(sellAmount);
      if (isNaN(sellAmountNum) || sellAmountNum <= 0) {
        setError('请输入有效的卖出金额（必须大于0）');
        return;
      }

      if (!sellDate) {
        setError('请选择卖出日期');
        return;
      }

      try {
        const emergencyFund = await db.emergencyFund
          .where('userId')
          .equals(userId)
          .first();

        const updatedFund: EmergencyFund = {
          userId,
          cashReserve: (emergencyFund?.cashReserve || 0) + sellAmountNum,
          highLiquidityAssets: emergencyFund?.highLiquidityAssets || 0,
          currency,
          totalReserve: (emergencyFund?.cashReserve || 0) + sellAmountNum + (emergencyFund?.highLiquidityAssets || 0),
          updatedAt: Date.now()
        };

        if (emergencyFund?.id) {
          await db.emergencyFund.update(emergencyFund.id, updatedFund);
        } else {
          await db.emergencyFund.add(updatedFund);
        }

        const sellTransaction: Transaction = {
          userId,
          type: 'active_income',
          category: `卖出资产: ${assetName.trim()}`,
          amount: sellAmountNum,
          currency,
          date: sellDate,
          updatedAt: Date.now(),
          is_recurring: false,
          recurring: false,
          activityType: 'investing',
          note: `卖出资产: ${assetName.trim()}`
        };
        // 确保数据库已打开
        if (!db.isOpen()) {
          await db.open();
        }
        
        console.log('准备保存卖出交易，userId:', userId, 'transaction:', sellTransaction);
        
        const savedId = await db.transactions.add(sellTransaction);
        console.log('✅ 卖出交易已保存到本地数据库，ID:', savedId);
        
        // 验证保存是否成功
        const savedTransaction = await db.transactions.get(savedId);
        if (!savedTransaction) {
          throw new Error('保存失败：数据未写入数据库');
        }
        console.log('✅ 验证保存成功，数据:', savedTransaction);
        
        // 再次验证：通过userId查询
        const allUserTransactions = await db.transactions
          .where('userId')
          .equals(userId)
          .toArray();
        console.log(`✅ 用户 ${userId} 共有 ${allUserTransactions.length} 条交易记录`);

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
    }
  };

  // 第一步：选择类型（消费/投资/资产）
  if (step === 1) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
          <h2 className="text-xl font-bold text-gray-800 mb-4">选择类型</h2>
          
          <div className="space-y-3">
            <button
              onClick={() => handleStep1Submit('consumption')}
              className="w-full px-6 py-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800 text-left"
            >
              <div className="font-semibold text-lg">收入/支出</div>
              <div className="text-sm opacity-90">记录收入或支出</div>
            </button>

            <button
              onClick={() => handleStep1Submit('investment')}
              className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
            >
              <div className="font-semibold text-lg">投资</div>
              <div className="text-sm opacity-90">买入资产，有概率计算</div>
            </button>

            <button
              onClick={() => handleStep1Submit('asset')}
              className="w-full px-6 py-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 active:bg-purple-800 text-left"
            >
              <div className="font-semibold text-lg">资产</div>
              <div className="text-sm opacity-90">登记/卖出：登记持有资产或卖出资产</div>
            </button>
          </div>

          <button
            onClick={onClose}
            className="w-full mt-4 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            取消
          </button>
        </div>
      </div>
    );
  }

  // 第二步：根据类型显示不同选项
  if (step === 2) {
    // 消费：先选择收入/支出
    if (actionType === 'consumption' && !direction) {
      return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-800 mb-4">选择类型</h2>
            
            <div className="space-y-3">
              <button
                onClick={() => handleDirectionSelect('income')}
                className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
              >
                <div className="font-semibold text-lg">收入 +</div>
                <div className="text-sm opacity-90">工资、股息、租金收入等</div>
                <div className="text-xs opacity-75 mt-1">默认符号：+</div>
              </button>
              
              <button
                onClick={() => handleDirectionSelect('expense')}
                className="w-full px-6 py-4 bg-red-600 text-white rounded-md hover:bg-red-700 active:bg-red-800 text-left"
              >
                <div className="font-semibold text-lg">支出 -</div>
                <div className="text-sm opacity-90">房租、水电、日常消费等</div>
                <div className="text-xs opacity-75 mt-1">默认符号：-</div>
              </button>
            </div>

            <button
              onClick={() => setStep(1)}
              className="w-full mt-4 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              上一步
            </button>
          </div>
        </div>
      );
    }

    // 消费：选择频率
    if (actionType === 'consumption' && direction) {
      return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-800 mb-4">选择频率</h2>
            
            <div className="space-y-3 mb-4">
              <button
                onClick={() => handleStep2Submit('recurring')}
                className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
              >
                <div className="font-semibold">周期性</div>
                <div className="text-sm opacity-90">改变失血/补血速度（压力持续）</div>
              </button>
              <button
                onClick={() => handleStep2Submit('one-time')}
                className="w-full px-6 py-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800 text-left"
              >
                <div className="font-semibold">一次性</div>
                <div className="text-sm opacity-90">改变现金余额（压力瞬时脉冲）</div>
              </button>
            </div>

            <button
              onClick={() => setDirection(null)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              上一步
            </button>
          </div>
        </div>
      );
    }

    // 投资：选择频率
    if (actionType === 'investment') {
      return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-800 mb-4">选择频率</h2>
            
            <div className="space-y-3 mb-4">
              <button
                onClick={() => handleStep2Submit('recurring')}
                className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
              >
                <div className="font-semibold">周期性</div>
                <div className="text-sm opacity-90">定期投资（如定投）</div>
              </button>
              <button
                onClick={() => handleStep2Submit('one-time')}
                className="w-full px-6 py-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800 text-left"
              >
                <div className="font-semibold">一次性</div>
                <div className="text-sm opacity-90">单次投资</div>
              </button>
            </div>

            <button
              onClick={() => setStep(1)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              上一步
            </button>
          </div>
        </div>
      );
    }

    // 资产：选择操作
    if (actionType === 'asset') {
      return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-800 mb-4">选择操作</h2>
            
            <div className="space-y-3 mb-4">
              <button
                onClick={() => handleStep2Submit('register')}
                className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
              >
                <div className="font-semibold">登记</div>
                <div className="text-sm opacity-90">登记持有的资产，询问未来预期变化</div>
              </button>
              <button
                onClick={() => handleStep2Submit('sell')}
                className="w-full px-6 py-4 bg-orange-600 text-white rounded-md hover:bg-orange-700 active:bg-orange-800 text-left"
              >
                <div className="font-semibold">卖出</div>
                <div className="text-sm opacity-90">卖出资产，转为纯现金（增加自由资金）</div>
              </button>
            </div>

            <button
              onClick={() => setStep(1)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              上一步
            </button>
          </div>
        </div>
      );
    }
  }

  // 第三步：填写表单
  // 消费：使用 TransactionForm 组件
  if (actionType === 'consumption' && direction && frequency) {
    return (
      <TransactionForm
        userId={userId}
        direction={direction}
        frequency={frequency}
        onSuccess={onSuccess}
        onClose={onClose}
        onBack={() => setStep(2)}
      />
    );
  }

  // 投资表单
  if (actionType === 'investment' && frequency) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-gray-800 mb-4">投资</h2>

          <form onSubmit={handleInvestmentSubmit} className="space-y-4">
            <div className="text-sm text-gray-600 mb-4 p-2 bg-green-50 rounded">
              {frequency === 'recurring' 
                ? '周期性投资：定期投资（如定投）'
                : '一次性投资：单次投资，有概率计算'}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                投资名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={investmentName}
                onChange={(e) => setInvestmentName(e.target.value)}
                placeholder="例如：BTC、黄金、股票"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                投资类型 <span className="text-red-500">*</span>
              </label>
              <select
                value={investmentType}
                onChange={(e) => setInvestmentType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">请选择投资类型</option>
                {ASSET_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                投资金额 <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={investmentCost}
                  onChange={(e) => setInvestmentCost(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  min="0.01"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                投资日期 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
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
                        ? 'bg-green-600 text-white border-green-600'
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
                        ? 'bg-green-600 text-white border-green-600'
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
                        ? 'bg-green-600 text-white border-green-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    每年
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasSalePlan}
                  onChange={(e) => setHasSalePlan(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium text-gray-700">有卖出计划（概率计算）</span>
              </label>
            </div>

            {hasSalePlan && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    预期卖出日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required={hasSalePlan}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    预期卖出金额 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={saleAmount}
                    onChange={(e) => setSaleAmount(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    min="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required={hasSalePlan}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    变现概率 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={saleConfidence}
                      onChange={(e) => setSaleConfidence(e.target.value)}
                      step="0.1"
                      min="0"
                      max="1"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required={hasSalePlan}
                    />
                    <span className="text-sm text-gray-500">0.0 - 1.0</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    1.0 = 100%确定会卖出，0.5 = 50%概率
                  </p>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                备注
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="可选：添加更多说明"
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                上一步
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                保存
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 资产表单（登记/卖出）
  if (actionType === 'asset') {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-gray-800 mb-4">资产</h2>

          <form onSubmit={handleAssetSubmit} className="space-y-4">
            <div className="text-sm text-gray-600 mb-4 p-2 bg-purple-50 rounded">
              {assetAction === 'register' 
                ? '登记资产：记录持有的资产，询问未来预期变化'
                : '卖出资产：卖出后转为纯现金，增加自由资金'}
            </div>

            {assetAction === 'register' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    资产名称
                  </label>
                  <input
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="例如：BTC、黄金、车（可选）"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    资产类型
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">请选择类型（可选）</option>
                    {ASSET_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    当前价值 <span className="text-gray-500 text-xs">（可选）</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={assetValue}
                      onChange={(e) => setAssetValue(e.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    如果填写，将用于计算预期金额
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    时间 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={changeDate}
                    onChange={(e) => setChangeDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    年化百分比 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={annualChangePercent}
                      onChange={(e) => setAnnualChangePercent(e.target.value)}
                      placeholder="10 或 -5"
                      step="0.1"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    正数=增长（如BTC +10%），负数=贬值（如车 -5%）
                  </p>
                </div>
              </>
            )}

            {assetAction === 'sell' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    卖出金额 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={sellAmount}
                      onChange={(e) => setSellAmount(e.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      min="0.01"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    卖出后，金额将增加到当前现金（自由资金）
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    卖出日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={sellDate}
                    onChange={(e) => setSellDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                备注
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="可选：添加更多说明"
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                上一步
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                保存
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return null;
};

export default QuickAddForm;
