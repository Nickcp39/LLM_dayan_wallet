import { useState, useEffect } from 'react';
import AuthService from './services/AuthService';
import LoginForm from './components/LoginForm';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import QuickAddForm from './components/QuickAddForm';
import QuickDeleteDialog from './components/QuickDeleteDialog';
import SyncStatus from './components/SyncStatus';
import UserSettings from './components/UserSettings';
import { initDatabase } from './db/database';
import { checkDataStorage } from './utils/checkDataStorage';
import { testDataPersistence } from './utils/testDataPersistence';

type Page = 'dashboard' | 'transactions';

function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [dbInitialized, setDbInitialized] = useState(false);
  const authService = new AuthService();

  useEffect(() => {
    // 初始化数据库
    initDatabase()
      .then(() => {
        setDbInitialized(true);
        // 检查是否已登录
        const currentUserId = authService.getUserId();
        if (currentUserId && authService.isAuthenticated()) {
          setUserId(currentUserId);
        }
        // 在开发环境下自动检查数据存储
        if ((import.meta as any).env?.DEV || (import.meta as any).env?.MODE === 'development') {
          checkDataStorage().catch(console.error);
          // 将测试函数暴露到全局，方便在控制台调用
          (window as any).testDataPersistence = testDataPersistence;
          (window as any).checkDataStorage = checkDataStorage;
        }
      })
      .catch((error) => {
        console.error('Failed to initialize database:', error);
        alert('数据库初始化失败，请刷新页面重试');
      });
  }, []);

  const handleLoginSuccess = (newUserId: string) => {
    setUserId(newUserId);
  };

  const handleLogout = () => {
    authService.logout();
    setUserId(null);
  };

  const handleFormSuccess = () => {
    setShowAddForm(false);
    setShowDeleteDialog(false);
    // 刷新数据
    window.location.reload();
  };

  // 等待数据库初始化完成
  if (!dbInitialized) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-gray-600">正在初始化数据库...</div>
        </div>
      </div>
    );
  }

  if (!userId) {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* 顶部导航栏 */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <h1 className="text-base sm:text-xl font-bold text-gray-800 truncate">富爸爸财务自由</h1>
            <div className="flex items-center gap-2 sm:gap-4">
              {/* 页面切换 */}
              <div className="flex gap-1 border border-gray-300 rounded-md">
                <button
                  onClick={() => setCurrentPage('dashboard')}
                  className={`px-3 py-1.5 text-xs sm:text-sm min-h-[44px] sm:min-h-0 rounded-l-md ${
                    currentPage === 'dashboard'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  首页
                </button>
                <button
                  onClick={() => setCurrentPage('transactions')}
                  className={`px-3 py-1.5 text-xs sm:text-sm min-h-[44px] sm:min-h-0 rounded-r-md ${
                    currentPage === 'transactions'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  交易
                </button>
              </div>
              <SyncStatus userId={userId} />
              <button
                onClick={() => setShowSettings(true)}
                className="px-2 sm:px-3 py-1.5 sm:py-1 text-xs sm:text-sm text-gray-700 hover:text-gray-900 min-h-[44px] sm:min-h-0"
              >
                设置
              </button>
              <button
                onClick={handleLogout}
                className="px-2 sm:px-3 py-1.5 sm:py-1 text-xs sm:text-sm text-gray-700 hover:text-gray-900 min-h-[44px] sm:min-h-0"
              >
                登出
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容 - 根据当前页面显示不同内容 */}
      <main className="max-w-7xl mx-auto">
        {currentPage === 'dashboard' ? (
          <Dashboard userId={userId} />
        ) : (
          <TransactionList userId={userId} />
        )}
      </main>

      {/* 统一操作按钮（固定在底部居中） */}
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 flex gap-4 z-30">
        <button
          onClick={() => setShowAddForm(true)}
          className="px-6 py-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 active:bg-blue-800 font-medium text-base min-h-[44px] flex items-center gap-2"
        >
          <span className="text-xl">+</span>
          <span>添加</span>
        </button>
        <button
          onClick={() => setShowEditDialog(true)}
          className="px-6 py-3 bg-green-600 text-white rounded-full shadow-lg hover:bg-green-700 active:bg-green-800 font-medium text-base min-h-[44px] flex items-center gap-2"
        >
          <span>修改</span>
        </button>
        <button
          onClick={() => setShowDeleteDialog(true)}
          className="px-6 py-3 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 active:bg-red-800 font-medium text-base min-h-[44px] flex items-center gap-2"
        >
          <span>删除</span>
        </button>
      </div>

      {/* 快速添加表单 */}
      {showAddForm && (
        <QuickAddForm
          userId={userId}
          onClose={() => setShowAddForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* 快速删除对话框 */}
      {showDeleteDialog && (
        <QuickDeleteDialog
          userId={userId}
          onClose={() => setShowDeleteDialog(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* 修改对话框 */}
      {showEditDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-bold text-gray-800">修改交易记录</h2>
              <button
                onClick={() => setShowEditDialog(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <TransactionList userId={userId} onClose={() => setShowEditDialog(false)} />
            </div>
          </div>
        </div>
      )}

      {/* 设置页面（弹窗或路由） */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">设置</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <UserSettings userId={userId} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
