import { useState } from 'react';
import SyncService from '../services/SyncService';
import AuthService from '../services/AuthService';

interface SyncStatusProps {
  userId: string;
}

type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

const SyncStatus = ({ userId }: SyncStatusProps) => {
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [message, setMessage] = useState('');
  const authService = new AuthService();

  const handleSync = async () => {
    if (!authService.isAuthenticated()) {
      setStatus('error');
      setMessage('请先登录');
      return;
    }

    setStatus('syncing');
    setMessage('同步中...');

    try {
      const syncService = new SyncService(userId);
      await syncService.sync();
      setStatus('success');
      setMessage('同步成功');
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, 2000);
    } catch (error) {
      setStatus('error');
      setMessage('同步失败，请检查网络连接');
      console.error('Sync failed:', error);
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'syncing':
        return 'text-blue-600';
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'syncing':
        return '🔄';
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      default:
        return '📡';
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleSync}
        disabled={status === 'syncing'}
        className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
      >
        {getStatusIcon()} {status === 'syncing' ? '同步中...' : '同步'}
      </button>
      {message && (
        <span className={`text-sm ${getStatusColor()}`}>{message}</span>
      )}
    </div>
  );
};

export default SyncStatus;
