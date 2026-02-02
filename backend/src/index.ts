import { Hono } from 'hono';
import { cors } from 'hono/cors';
import * as authRoutes from './routes/auth';
import * as syncRoutes from './routes/sync';
import * as healthRoutes from './routes/health';

type Env = {
  DB?: D1Database;
  JWT_SECRET?: string;
};

const app = new Hono<{ Bindings: Env }>();

// CORS 配置
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// 健康检查
app.get('/api/v1/health', healthRoutes.healthCheck);

// 认证路由
app.post('/api/v1/auth/magic-link', authRoutes.sendMagicLink);
app.post('/api/v1/auth/verify', authRoutes.verifyCode);

// 同步路由
app.get('/api/v1/sync/check', syncRoutes.checkCloudUpdate);
app.post('/api/v1/sync/push', syncRoutes.pushToCloud);
app.get('/api/v1/sync/pull', syncRoutes.pullFromCloud);

export default app;
