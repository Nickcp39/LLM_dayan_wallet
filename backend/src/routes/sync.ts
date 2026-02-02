import { Context } from 'hono';
import { extractUserId } from '../utils/auth';

// 检查云端最后修改时间
export async function checkCloudUpdate(c: Context) {
  try {
    const secret = c.env.JWT_SECRET || 'dev-secret-key-change-in-production';
    const userId = extractUserId(c.req.raw, secret);

    if (!userId) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const db = c.env.DB;
    
    if (!db) {
      return c.json({
        success: true,
        data: {
          lastCloudUpdate: 0
        }
      });
    }
    
    // 查询该用户最后一条记录的更新时间
    const result = await db.prepare(
      'SELECT MAX(updated_at) as lastUpdate FROM transactions WHERE user_id = ?'
    ).bind(userId).first();

    const lastCloudUpdate = result?.lastUpdate || 0;

    return c.json({
      success: true,
      data: {
        lastCloudUpdate
      }
    });
  } catch (error) {
    console.error('Check cloud update error:', error);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
}

// 推送本地数据到云端
export async function pushToCloud(c: Context) {
  try {
    const secret = c.env.JWT_SECRET || 'dev-secret-key-change-in-production';
    const userId = extractUserId(c.req.raw, secret);

    if (!userId) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const { transactions, lastUpdate } = await c.req.json();

    if (!Array.isArray(transactions)) {
      return c.json({ success: false, error: 'Invalid transactions data' }, 400);
    }

    const db = c.env.DB;

    if (!db) {
      return c.json({ success: false, error: 'Database not configured' }, 500);
    }

    // 删除该用户的所有旧数据
    await db.prepare('DELETE FROM transactions WHERE user_id = ?').bind(userId).run();

    // 插入新数据
    if (transactions.length > 0) {
      const stmt = db.prepare(`
        INSERT INTO transactions (id, user_id, type, category, amount, currency, date, updated_at, recurring, due_date, asset_id, debt_id, trade_off_asset)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const batch = transactions.map((t: any) =>
        stmt.bind(
          t.id || null,
          userId,
          t.type,
          t.category,
          t.amount,
          t.currency || 'CNY', // 默认人民币
          t.date,
          t.updatedAt,
          t.recurring ? 1 : 0,
          t.dueDate || null,
          t.assetId || null,
          t.debtId || null,
          t.tradeOffAsset || null
        )
      );

      await db.batch(batch);
    }

    // 更新同步元数据
    await db.prepare(`
      INSERT OR REPLACE INTO sync_meta (user_id, last_local_update, last_cloud_update)
      VALUES (?, ?, ?)
    `).bind(userId, lastUpdate, lastUpdate).run();

    return c.json({
      success: true,
      data: {
        synced: transactions.length
      }
    });
  } catch (error) {
    console.error('Push to cloud error:', error);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
}

// 从云端拉取数据
export async function pullFromCloud(c: Context) {
  try {
    const secret = c.env.JWT_SECRET || 'dev-secret-key-change-in-production';
    const userId = extractUserId(c.req.raw, secret);

    if (!userId) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const db = c.env.DB;

    if (!db) {
      return c.json({
        success: true,
        data: {
          transactions: [],
          lastUpdate: 0
        }
      });
    }

    // 查询该用户的所有数据
    const result = await db.prepare(
      `SELECT id, user_id as userId, type, category, amount, currency, date, updated_at as updatedAt,
              recurring, due_date as dueDate, asset_id as assetId, debt_id as debtId, trade_off_asset as tradeOffAsset
       FROM transactions
       WHERE user_id = ?
       ORDER BY updated_at DESC`
    ).bind(userId).all();

    const transactions = result.results.map((row: any) => ({
      id: row.id,
      userId: row.userId,
      type: row.type,
      category: row.category,
      amount: row.amount,
      currency: row.currency || 'CNY', // 默认人民币
      date: row.date,
      updatedAt: row.updatedAt,
      recurring: row.recurring === 1,
      dueDate: row.dueDate || undefined,
      assetId: row.assetId || undefined,
      debtId: row.debtId || undefined,
      tradeOffAsset: row.tradeOffAsset || undefined
    }));

    // 获取最后更新时间
    const lastUpdateResult = await db.prepare(
      'SELECT MAX(updated_at) as lastUpdate FROM transactions WHERE user_id = ?'
    ).bind(userId).first();

    const lastUpdate = lastUpdateResult?.lastUpdate || 0;

    return c.json({
      success: true,
      data: {
        transactions,
        lastUpdate
      }
    });
  } catch (error) {
    console.error('Pull from cloud error:', error);
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
}
