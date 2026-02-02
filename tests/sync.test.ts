import { describe, it, expect, beforeEach } from 'vitest';
import { db, Transaction } from '../frontend/src/db/database';
import SyncService from '../frontend/src/services/SyncService';

describe('Sync Service', () => {
  const testUserId = 'test-user-123';

  beforeEach(async () => {
    // 清空测试数据
    await db.transactions.where('userId').equals(testUserId).delete();
  });

  it('should calculate last local update time correctly', async () => {
    const now = Date.now();
    
    await db.transactions.add({
      userId: testUserId,
      type: 'passive_income',
      category: '房租',
      amount: 5000,
      date: '2024-01-15',
      updatedAt: now
    });

    const syncService = new SyncService(testUserId);
    const lastUpdate = await (syncService as any).getLastLocalUpdate();
    
    expect(lastUpdate).toBe(now);
  });

  it('should handle empty transactions', async () => {
    const syncService = new SyncService(testUserId);
    const lastUpdate = await (syncService as any).getLastLocalUpdate();
    
    expect(lastUpdate).toBe(0);
  });
});
