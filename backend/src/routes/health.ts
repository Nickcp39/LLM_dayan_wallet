import { Context } from 'hono';

export async function healthCheck(c: Context) {
  return c.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: Date.now()
    }
  });
}
