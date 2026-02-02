import { useState, useEffect } from 'react';
import { db } from '../db/database';
import { formatCurrency } from '../utils/currency';

interface QuickDeleteDialogProps {
  userId: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface DeletableItem {
  id: number | undefined;
  type: 'transaction' | 'asset' | 'debt';
  name: string;
  amount: number;
  currency?: 'USD' | 'CNY';
  note?: string; // 备注信息
}

const QuickDeleteDialog = ({ userId, onClose, onSuccess }: QuickDeleteDialogProps) => {
  const [items, setItems] = useState<DeletableItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();
  }, [userId]);

  const loadItems = async () => {
    try {
      const [transactions, assets, debts] = await Promise.all([
        db.transactions.where('userId').equals(userId).toArray(),
        db.assets.where('userId').equals(userId).toArray(),
        db.debts.where('userId').equals(userId).toArray()
      ]);

      const allItems: DeletableItem[] = [
        ...transactions.map(tx => ({
          id: tx.id,
          type: 'transaction' as const,
          name: tx.note 
            ? `${tx.category} - ${tx.note} (${getTypeLabel(tx.type)})`
            : `${tx.category} (${getTypeLabel(tx.type)})`,
          amount: tx.amount,
          currency: tx.currency,
          note: tx.note
        })),
        ...assets.map(asset => ({
          id: asset.id,
          type: 'asset' as const,
          name: `${asset.name} (${asset.type})`,
          amount: asset.monthlyCashflow,
          currency: asset.currency
        })),
        ...debts.map(debt => ({
          id: debt.id,
          type: 'debt' as const,
          name: `${debt.name} (${debt.type})`,
          amount: debt.monthlyInterest,
          currency: debt.currency
        }))
      ];

      setItems(allItems);
    } catch (error) {
      console.error('Failed to load items:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      'active_income': '主动收入',
      'passive_income': '被动收入',
      'hard_expense': '硬支出',
      'flex_expense': '软支出',
      'asset_build': '资产购入'
    };
    return labels[type] || type;
  };

  const toggleSelection = (item: DeletableItem) => {
    const key = `${item.type}-${item.id}`;
    const newSelected = new Set(selectedIds);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedIds(newSelected);
  };

  const handleDelete = async () => {
    if (selectedIds.size === 0) {
      alert('请选择要删除的项');
      return;
    }

    if (!window.confirm(`确定要删除选中的 ${selectedIds.size} 项吗？`)) {
      return;
    }

    try {
      const deletePromises: Promise<void>[] = [];

      selectedIds.forEach(key => {
        const [type, idStr] = key.split('-');
        const id = parseInt(idStr);

        if (type === 'transaction') {
          deletePromises.push(db.transactions.delete(id));
        } else if (type === 'asset') {
          deletePromises.push(db.assets.delete(id));
        } else if (type === 'debt') {
          deletePromises.push(db.debts.delete(id));
        }
      });

      await Promise.all(deletePromises);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to delete items:', error);
      alert('删除失败，请重试');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="text-gray-500">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-800 mb-4">选择要删除的项</h2>

        {items.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            暂无可删除的项
          </div>
        ) : (
          <div className="space-y-2 mb-4">
            {items.map((item) => {
              const key = `${item.type}-${item.id}`;
              const isSelected = selectedIds.has(key);
              
              return (
                <label
                  key={key}
                  className={`flex items-center p-3 border-2 rounded-md cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelection(item)}
                    className="mr-3 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">{item.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      {item.currency && (
                        <div className="text-sm text-gray-500">
                          {formatCurrency(item.amount, item.currency)}
                        </div>
                      )}
                      {item.note && (
                        <div className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                          {item.note}
                        </div>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={handleDelete}
            disabled={selectedIds.size === 0}
            className={`flex-1 px-4 py-2 rounded-md text-white ${
              selectedIds.size === 0
                ? 'bg-gray-300 cursor-not-allowed'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            删除选中 ({selectedIds.size})
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickDeleteDialog;
