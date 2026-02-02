import { useState, useEffect } from 'react';
import { db, UserSettings as UserSettingsType } from '../db/database';

interface UserSettingsProps {
  userId: string;
}

const UserSettings = ({ userId }: UserSettingsProps) => {
  const [baseCurrency, setBaseCurrency] = useState<'USD' | 'CNY'>('CNY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, [userId]);

  const loadSettings = async () => {
    try {
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('加载用户设置，userId:', userId);
      const settings = await db.userSettings.where('userId').equals(userId).first();
      if (settings) {
        setBaseCurrency(settings.baseCurrency);
        console.log('✅ 用户设置已加载:', settings);
      } else {
        console.log('ℹ️ 用户暂无设置，使用默认值');
      }
    } catch (error) {
      console.error('❌ 加载用户设置失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('准备保存用户设置，userId:', userId, 'baseCurrency:', baseCurrency);
      
      const existing = await db.userSettings.where('userId').equals(userId).first();
      
      const settings: UserSettingsType = {
        userId,
        baseCurrency,
        updatedAt: Date.now()
      };

      let savedId: number | undefined;
      if (existing && existing.id) {
        await db.userSettings.update(existing.id, settings);
        savedId = existing.id;
        console.log('✅ 用户设置已更新，ID:', savedId);
      } else {
        const newId = await db.userSettings.add(settings);
        savedId = typeof newId === 'number' ? newId : undefined;
        console.log('✅ 用户设置已保存，ID:', savedId);
      }

      // 验证保存是否成功
      const saved = await db.userSettings.get(savedId!);
      if (!saved) {
        throw new Error('保存失败：数据未写入数据库');
      }
      console.log('✅ 验证保存成功，数据:', saved);
      
      // 再次验证：通过userId查询
      const verified = await db.userSettings.where('userId').equals(userId).first();
      if (!verified || verified.baseCurrency !== baseCurrency) {
        throw new Error('保存失败：数据验证失败');
      }
      console.log('✅ 数据持久化验证通过：可以通过userId查询到刚保存的设置');
      
      // 自动同步到云端
      try {
        const SyncService = (await import('../services/SyncService')).default;
        const syncService = new SyncService(userId);
        await syncService.sync();
        console.log('✅ 用户设置已同步到云端');
      } catch (syncError) {
        console.warn('自动同步失败，请稍后手动同步:', syncError);
      }

      setMessage({ type: 'success', text: '设置已保存' });
      
      // 3秒后清除消息
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (error) {
      console.error('❌ 保存用户设置失败:', error);
      const errorMessage = error instanceof Error ? error.message : '保存失败，请重试';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-800">用户设置</h1>

      <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
        <h2 className="text-base sm:text-lg font-semibold text-gray-700 mb-4">基础货币设置</h2>
        <p className="text-sm text-gray-500 mb-4">
          选择您的基础货币。所有交易将自动转换为基础货币进行统计和计算。
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              基础货币
            </label>
            <select
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as 'USD' | 'CNY')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="CNY">人民币 (CNY)</option>
              <option value="USD">美元 (USD)</option>
            </select>
            <p className="text-xs text-gray-400 mt-1">
              例如：如果您选择美元，那么所有人民币交易将按当天汇率转换为美元进行统计。
            </p>
          </div>

          {message && (
            <div
              className={`p-3 rounded-md ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-800'
                  : 'bg-red-50 text-red-800'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] sm:min-h-0"
          >
            {saving ? '保存中...' : '保存设置'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserSettings;
