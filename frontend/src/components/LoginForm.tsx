import { useState } from 'react';
import AuthService from '../services/AuthService';

interface LoginFormProps {
  onLoginSuccess: (userId: string) => void;
}

const LoginForm = ({ onLoginSuccess }: LoginFormProps) => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [loginMethod, setLoginMethod] = useState<'magic' | 'password'>('magic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const authService = new AuthService();

  // 默认账号配置
  const DEFAULT_ACCOUNT = {
    email: 'nickcp39@gmail.com',
    password: '1qaz2wsx3edc'
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.requestMagicLink(email);
      setStep('code');
    } catch (err) {
      setError('发送验证码失败，请重试');
      console.error('Failed to send magic link:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { userId } = await authService.verifyToken(email, code);
      onLoginSuccess(userId);
    } catch (err) {
      setError('验证码错误，请重试');
      console.error('Failed to verify code:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 验证默认账号
      if (email === DEFAULT_ACCOUNT.email && password === DEFAULT_ACCOUNT.password) {
        // 使用默认账号直接登录（生成一个固定的 userId）
        const userId = await authService.loginWithPassword(email, password);
        onLoginSuccess(userId);
      } else {
        setError('邮箱或密码错误');
      }
    } catch (err) {
      setError('登录失败，请重试');
      console.error('Failed to login:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = () => {
    setEmail(DEFAULT_ACCOUNT.email);
    setPassword(DEFAULT_ACCOUNT.password);
    setLoginMethod('password');
    setStep('password');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          富爸爸财务自由
        </h1>

        {/* 快速登录按钮 */}
        {step === 'email' && (
          <div className="mb-4">
            <button
              type="button"
              onClick={handleQuickLogin}
              className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 mb-4"
            >
              快速登录（默认账号）
            </button>
            <div className="text-center text-sm text-gray-500 mb-4">或</div>
          </div>
        )}

        {/* 登录方式选择 */}
        {step === 'email' && (
          <div className="mb-4">
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setLoginMethod('magic')}
                className={`flex-1 px-4 py-2 rounded-md ${
                  loginMethod === 'magic'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                验证码登录
              </button>
              <button
                type="button"
                onClick={() => setLoginMethod('password')}
                className={`flex-1 px-4 py-2 rounded-md ${
                  loginMethod === 'password'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                密码登录
              </button>
            </div>
          </div>
        )}

        {step === 'email' && loginMethod === 'magic' ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱地址
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? '发送中...' : '发送验证码'}
            </button>
          </form>
        ) : step === 'email' && loginMethod === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱地址
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? '登录中...' : '登录'}
            </button>
            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
            >
              返回
            </button>
          </form>
        ) : step === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱地址
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? '登录中...' : '登录'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setEmail('');
                setPassword('');
              }}
              className="w-full px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
            >
              返回
            </button>
          </form>
        ) : step === 'code' ? (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                验证码
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="请输入验证码"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-500 mt-1">
                验证码已发送到 {email}
              </p>
            </div>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('email')}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                返回
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? '验证中...' : '验证'}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
};

export default LoginForm;
