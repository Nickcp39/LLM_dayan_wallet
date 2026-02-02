import { useState } from 'react';
import { db, SeedAsset } from '../db/database';
import { ASSET_TYPES } from '../constants/categories';

interface SeedAssetFormProps {
  userId: string;
  defaultDate?: string;
  onClose: () => void;
  onSuccess: () => void;
}

const SeedAssetForm = ({ userId, defaultDate, onClose, onSuccess }: SeedAssetFormProps) => {
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [cost, setCost] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'CNY'>('CNY');
  const [date, setDate] = useState(defaultDate || new Date().toISOString().split('T')[0]);
  const [hasSalePlan, setHasSalePlan] = useState(false);
  const [saleDate, setSaleDate] = useState('');
  const [saleAmount, setSaleAmount] = useState('');
  const [saleConfidence, setSaleConfidence] = useState('1.0');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('请输入资产名称');
      return;
    }

    const costNum = parseFloat(cost);
    if (isNaN(costNum) || costNum <= 0) {
      setError('请输入有效的成本（必须大于0）');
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
      const seedAsset: SeedAsset = {
        userId,
        name: name.trim(),
        type: type || '其他资产',
        initialCost: costNum,
        currency,
        expectedSaleDate: hasSalePlan ? saleDate : undefined,
        expectedSaleAmount: hasSalePlan ? parseFloat(saleAmount) : undefined,
        expectedSaleCurrency: hasSalePlan ? currency : undefined,
        confidence: hasSalePlan ? parseFloat(saleConfidence) : 0,
        note: note.trim() || undefined,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await db.seedAssets.add(seedAsset);
      onSuccess();
      onClose();
    } catch (err) {
      setError('保存失败，请重试');
      console.error('Failed to save seed asset:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-800 mb-4">添加种子资产</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-gray-600 mb-4 p-2 bg-green-50 rounded">
            种子资产：买入时扣钱，在预期表埋下"补给包"
          </div>

          {/* 资产名称 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              资产名称 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：BTC、黄金、车"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* 资产类型 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              资产类型
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">请选择类型</option>
              {ASSET_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* 买入成本 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              买入成本 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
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

          {/* 买入日期 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              买入日期 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* 是否有卖出计划 */}
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={hasSalePlan}
                onChange={(e) => setHasSalePlan(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm font-medium text-gray-700">有卖出计划（在预期表埋下补给包）</span>
            </label>
          </div>

          {/* 卖出计划 */}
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

          {/* 备注 */}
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
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              取消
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
};

export default SeedAssetForm;
