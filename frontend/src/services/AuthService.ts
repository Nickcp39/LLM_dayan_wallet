class AuthService {
  private apiUrl: string;

  constructor(apiUrl: string = '/api/v1') {
    this.apiUrl = apiUrl;
  }

  // 请求 Magic Link
  async requestMagicLink(email: string): Promise<void> {
    const response = await fetch(`${this.apiUrl}/auth/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    if (!response.ok) {
      throw new Error('Failed to send magic link');
    }
  }

  // 验证 Magic Link Token
  async verifyToken(email: string, code: string): Promise<{ token: string; userId: string }> {
    const response = await fetch(`${this.apiUrl}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code })
    });

    if (!response.ok) {
      throw new Error('Invalid verification code');
    }

    const data = await response.json();
    const { token, userId } = data.data;
    
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_id', userId);
    
    return { token, userId };
  }

  // 获取当前 Token
  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  // 获取当前用户ID
  getUserId(): string | null {
    return localStorage.getItem('user_id');
  }

  // 登出
  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_id');
  }

  // 检查是否已登录
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // 密码登录（用于默认账号）
  async loginWithPassword(email: string, password: string): Promise<string> {
    // 默认账号配置
    const DEFAULT_ACCOUNT = {
      email: 'nickcp39@gmail.com',
      password: '1qaz2wsx3edc'
    };

    // 验证默认账号
    if (email === DEFAULT_ACCOUNT.email && password === DEFAULT_ACCOUNT.password) {
      // 生成固定的 userId（基于邮箱的哈希，确保每次登录都是同一个用户）
      const userId = `user-${btoa(email).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)}`;
      
      // 生成一个简单的 token（开发环境）
      const token = btoa(JSON.stringify({ userId, email, timestamp: Date.now() }));
      
      localStorage.setItem('auth_token', token);
      localStorage.setItem('user_id', userId);
      
      return userId;
    } else {
      throw new Error('Invalid email or password');
    }
  }
}

export default AuthService;
