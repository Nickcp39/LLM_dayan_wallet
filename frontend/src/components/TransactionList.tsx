import { useState, useEffect } from 'react';
import { db, Transaction } from '../db/database';
import { formatCurrency } from '../utils/currency';
import TransactionEditForm from './TransactionEditForm';

interface TransactionListProps {
  userId: string;
  onClose?: () => void;
}

const TransactionList = ({ userId, onClose }: TransactionListProps) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [filter, setFilter] = useState<'all' | 'recurring' | 'one-time'>('all');

  useEffect(() => {
    loadTransactions();
  }, [userId, filter]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      
      // 确保数据库已打开
      if (!db.isOpen()) {
        await db.open();
      }
      
      console.log('加载交易记录，userId:', userId);
      
      // 先查询所有数据，看看数据库中有多少条
      const allDbTransactions = await db.transactions.toArray();
      console.log(`数据库中共有 ${allDbTransactions.length} 条交易记录`);
      
      // 查询当前用户的数据
      let allTransactions = await db.transactions
        .where('userId')
        .equals(userId)
        .sortBy('date');
      
      console.log(`用户 ${userId} 共有 ${allTransactions.length} 条交易记录`);

      // 按日期倒序排列（最新的在前）
      allTransactions = allTransactions.reverse();

      // 应用过滤器
      if (filter === 'recurring') {
        allTransactions = allTransactions.filter(t => t.is_recurring === true);
      } else if (filter === 'one-time') {
        allTransactions = allTransactions.filter(t => !t.is_recurring);
      }

      setTransactions(allTransactions);
      
      if (allTransactions.length === 0 && allDbTransactions.length > 0) {
        console.warn('⚠️ 警告：数据库中有数据，但当前用户查询不到！');
        console.warn('当前userId:', userId);
        console.warn('数据库中的userId列表:', [...new Set(allDbTransactions.map(t => t.userId))]);
      }
    } catch (error) {
      console.error('Failed to load transactions:', error);
      console.error('错误详情:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('确定要删除这条交易记录吗？')) {
      try {
        await db.transactions.delete(id);
        await loadTransactions();
      } catch (error) {
        console.error('Failed to delete transaction:', error);
        alert('删除失败，请重试');
      }
    }
  };

  const getTransactionTypeLabel = (type: Transaction['type']): string => {
    const labels: Record<Transaction['type'], string> = {
      active_income: '主动收入',
      passive_income: '被动收入',
      hard_expense: '硬支出',
      flex_expense: '软支出',
      asset_build: '资产购入'
    };
    return labels[type] || type;
  };

  const getRecurringPeriodLabel = (period?: 'monthly' | 'weekly' | 'yearly'): string => {
    if (!period) return '';
    const labels = {
      monthly: '每月',
      weekly: '每周',
      yearly: '每年'
    };
    return labels[period];
  };

  if (loading) {
    return (
      <div className="p-4 text-center text-gray-600">加载中...</div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      {!onClose && <h2 className="text-xl font-bold text-gray-800 mb-4">交易记录</h2>}

      {/* 过滤器 */}
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-md text-sm ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          全部
        </button>
        <button
          onClick={() => setFilter('recurring')}
          className={`px-4 py-2 rounded-md text-sm ${
            filter === 'recurring'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          周期性
        </button>
        <button
          onClick={() => setFilter('one-time')}
          className={`px-4 py-2 rounded-md text-sm ${
            filter === 'one-time'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          一次性
        </button>
      </div>

      {/* 交易列表 */}
      {transactions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          暂无交易记录
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="bg-white rounded-lg shadow p-4 border border-gray-200"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-sm font-medium ${
                      transaction.type === 'active_income' || transaction.type === 'passive_income'
                        ? 'text-green-600'
                        : transaction.type === 'asset_build'
                        ? 'text-blue-600'
                        : 'text-red-600'
                    }`}>
                      {getTransactionTypeLabel(transaction.type)}
                    </span>
                    {transaction.is_recurring && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        {getRecurringPeriodLabel(transaction.recurringPeriod)}
                      </span>
                    )}
                  </div>
                  <div className="text-lg font-semibold text-gray-800 mb-1">
                    {transaction.category}
                  </div>
                  <div className="text-sm text-gray-600 mb-1">
                    {formatCurrency(transaction.amount, transaction.currency)}
                  </div>
                  <div className="text-xs text-gray-500">
                    {transaction.date}
                    {transaction.note && ` · ${transaction.note}`}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleEdit(transaction)}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => transaction.id && handleDelete(transaction.id)}
                    className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 编辑表单 */}
      {editingTransaction && (
        <TransactionEditForm
          transaction={editingTransaction}
          userId={userId}
          onClose={() => {
            setEditingTransaction(null);
            loadTransactions();
          }}
          onSuccess={() => {
            setEditingTransaction(null);
            loadTransactions();
            // 如果是在对话框中，关闭对话框
            if (onClose) {
              onClose();
            }
          }}
        />
      )}
    </div>
  );
};

export default TransactionList;
