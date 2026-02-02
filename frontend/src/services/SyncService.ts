import { db } from '../db/database';
import AuthService from './AuthService';

class SyncService {
  private userId: string;
  private apiUrl: string;
  private authService: AuthService;

  constructor(userId: string, apiUrl: string = '/api/v1') {
    this.userId = userId;
    this.apiUrl = apiUrl;
    this.authService = new AuthService(apiUrl);
  }

  // 获取本地最后修改时间
  private async getLastLocalUpdate(): Promise<number> {
    const allTransactions = await db.transactions
      .where('userId').equals(this.userId)
      .toArray();
    
    if (allTransactions.length === 0) return 0;
    
    const latest = allTransactions.reduce((max, tx) => 
      (tx.updatedAt || 0) > (max?.updatedAt || 0) ? tx : max
    );
    return latest?.updatedAt || 0;
  }

  // 同步：比对时间戳，决定以哪边为准
  async sync(): Promise<void> {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const lastLocal = await this.getLastLocalUpdate();
    
    // 获取云端最后修改时间
    const response = await fetch(`${this.apiUrl}/sync/check?userId=${this.userId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to check cloud update time');
    }

    const { data } = await response.json();
    const { lastCloudUpdate } = data;
    
    if (lastLocal > lastCloudUpdate) {
      // 本地更新，推送到云端
      await this.pushToCloud();
    } else if (lastCloudUpdate > lastLocal) {
      // 云端更新，拉取到本地
      await this.pullFromCloud();
    }
    // 如果相等，无需同步
  }

  // 推送本地数据到云端
  private async pushToCloud(): Promise<void> {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const allTransactions = await db.transactions
      .where('userId').equals(this.userId)
      .toArray();
    
    const lastUpdate = await this.getLastLocalUpdate();

    const response = await fetch(`${this.apiUrl}/sync/push`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        userId: this.userId,
        transactions: allTransactions,
        lastUpdate
      })
    });

    if (!response.ok) {
      throw new Error('Failed to push data to cloud');
    }
  }

  // 从云端拉取数据
  private async pullFromCloud(): Promise<void> {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${this.apiUrl}/sync/pull?userId=${this.userId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to pull data from cloud');
    }

    const { data } = await response.json();
    const { transactions } = data;
    
    // Last-Write-Wins：直接替换本地数据
    await db.transactions
      .where('userId').equals(this.userId)
      .delete();
    
    if (transactions.length > 0) {
      await db.transactions.bulkAdd(transactions);
    }
  }
}

export default SyncService;
