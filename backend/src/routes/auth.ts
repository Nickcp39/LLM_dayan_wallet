import { Context } from 'hono';
import { createJWT } from '../utils/auth';

// 存储验证码（生产环境应使用 Redis 或数据库）
const verificationCodes = new Map<string, { code: string; expiresAt: number }>();

// 生成6位随机验证码
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// 发送验证码到邮箱（简化版本，实际应使用邮件服务）
export async function sendMagicLink(c: Context) {
  try {
    const { email } = await c.req.json();

    if (!email || !email.includes('@')) {
      return c.json({ success: false, error: 'Invalid email' }, 400);
    }

    const code = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10分钟过期

    verificationCodes.set(email, { code, expiresAt });

    // 简化版本：直接返回验证码（生产环境应发送邮件）
    console.log(`Verification code for ${email}: ${code}`);

    return c.json({
      success: true,
      data: {
        message: '验证码已发送（开发环境：请查看控制台）',
        // 开发环境返回验证码，生产环境不返回
        code: process.env.NODE_ENV === 'development' ? code : undefined
      }
    });
  } catch (error) {
    return c.json({ success: false, error: 'Failed to send magic link' }, 500);
  }
}

// 验证验证码并返回 JWT
export async function verifyCode(c: Context) {
  try {
    const { email, code } = await c.req.json();

    if (!email || !code) {
      return c.json({ success: false, error: 'Email and code required' }, 400);
    }

    const stored = verificationCodes.get(email);
    if (!stored) {
      return c.json({ success: false, error: 'Invalid or expired code' }, 400);
    }

    if (stored.expiresAt < Date.now()) {
      verificationCodes.delete(email);
      return c.json({ success: false, error: 'Code expired' }, 400);
    }

    if (stored.code !== code) {
      return c.json({ success: false, error: 'Invalid code' }, 400);
    }

    // 验证成功，生成 JWT
    const secret = c.env.JWT_SECRET || 'dev-secret-key-change-in-production';
    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // 创建或获取用户（简化版本）
    // 生产环境应查询数据库

    const token = createJWT({ userId, email }, secret);

    // 清除验证码
    verificationCodes.delete(email);

    return c.json({
      success: true,
      data: {
        token,
        userId
      }
    });
  } catch (error) {
    return c.json({ success: false, error: 'Failed to verify code' }, 500);
  }
}
