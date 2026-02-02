import { useState, useEffect } from 'react';
import { db, EmergencyFund } from '../db/database';
import { formatCurrency } from '../utils/currency';

interface CurrentCashCardProps {
  userId: string;
}

const CurrentCashCard = ({ userId }: CurrentCashCardProps) => {
  const [cash, setCash] = useState<number>(0);
  const [currency, setCurrency] = useState<'USD' | 'CNY'>('CNY');
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(true);

  // 加载当前现金
  useEffect(() => {
    const loadCash = async () => {
      try {
        const emergencyFund = await db.emergencyFund
          .where('userId')
          .equals(userId)
          .first();
        
        if (emergencyFund) {
          setCash(emergencyFund.cashReserve);
          setCurrency(emergencyFund.currency);
        } else {
          // 如果没有记录，创建默认记录
          const defaultFund: EmergencyFund = {
            userId,
            cashReserve: 0,
            highLiquidityAssets: 0,
            currency: 'CNY',
            totalReserve: 0,
            updatedAt: Date.now()
          };
          await db.emergencyFund.add(defaultFund);
          setCash(0);
          setCurrency('CNY');
        }
      } catch (error) {
        console.error('Failed to load current cash:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCash();

    // 监听数据库变化
    const interval = setInterval(loadCash, 2000);
    return () => clearInterval(interval);
  }, [userId]);

  const handleEditClick = () => {
    setEditValue(cash.toString());
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue('');
    setShowConfirm(false);
  };

  const handleSave = async () => {
    const newValue = parseFloat(editValue);
    if (isNaN(newValue) || newValue < 0) {
      alert('请输入有效的金额（必须 >= 0）');
      return;
    }

    // 如果金额变化较大，需要确认
    const diff = Math.abs(newValue - cash);
    const threshold = cash * 0.1; // 变化超过10%需要确认

    if (diff > threshold && diff > 1000) {
      // 需要确认
      if (!showConfirm) {
        setShowConfirm(true);
        return;
      }
    }

    try {
      const emergencyFund = await db.emergencyFund
        .where('userId')
        .equals(userId)
        .first();

      const updatedFund: EmergencyFund = {
        userId,
        cashReserve: newValue,
        highLiquidityAssets: emergencyFund?.highLiquidityAssets || 0,
        currency,
        totalReserve: newValue + (emergencyFund?.highLiquidityAssets || 0),
        updatedAt: Date.now()
      };

      if (emergencyFund?.id) {
        await db.emergencyFund.update(emergencyFund.id, updatedFund);
      } else {
        await db.emergencyFund.add(updatedFund);
      }

      setCash(newValue);
      setIsEditing(false);
      setEditValue('');
      setShowConfirm(false);
    } catch (error) {
      console.error('Failed to update current cash:', error);
      alert('保存失败，请重试');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4 border-2 border-blue-200">
      <div className="flex justify-between items-center">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-gray-600 mb-1">当前现金（自由资金）</h3>
          {!isEditing ? (
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-blue-600">
                {formatCurrency(cash, currency)}
              </div>
              <button
                onClick={handleEditClick}
                className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 border border-blue-300 rounded hover:bg-blue-50"
              >
                ✏️ 修改
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={editValue}
                  onChange={(e) => {
                    setEditValue(e.target.value);
                    setShowConfirm(false);
                  }}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
                  autoFocus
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
              {showConfirm && (
                <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                  ⚠️ 金额变化较大，请确认是否正确
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="flex-1 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                >
                  保存
                </button>
                <button
                  onClick={handleCancel}
                  className="flex-1 px-3 py-1 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 text-sm"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2">
        💡 自由资金作为锚定，用于计算生存压力
      </p>
    </div>
  );
};

export default CurrentCashCard;
