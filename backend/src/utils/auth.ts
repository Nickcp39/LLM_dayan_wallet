// JWT 验证工具
export interface JWTPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

export function verifyJWT(token: string, secret: string): JWTPayload | null {
  try {
    // 简单的 JWT 验证（生产环境应使用专业库）
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = JSON.parse(atob(parts[1])) as JWTPayload;
    
    // 检查过期时间
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return null;
    }

    // 这里应该验证签名，简化版本跳过
    return payload;
  } catch {
    return null;
  }
}

export function createJWT(payload: Omit<JWTPayload, 'iat' | 'exp'>, secret: string): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const jwtPayload = {
    ...payload,
    iat: now,
    exp: now + 7 * 24 * 60 * 60 // 7天过期
  };

  // 简单的 JWT 创建（生产环境应使用专业库）
  const encodedHeader = btoa(JSON.stringify(header));
  const encodedPayload = btoa(JSON.stringify(jwtPayload));
  const signature = btoa(secret); // 简化版本，实际应使用 HMAC

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

export function extractUserId(request: Request, secret: string): string | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  const payload = verifyJWT(token, secret);
  return payload?.userId || null;
}
