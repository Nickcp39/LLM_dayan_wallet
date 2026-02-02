// 汇率服务：自动获取和缓存汇率数据

export type Currency = 'USD' | 'CNY';

interface ExchangeRateCache {
  rate: number;           // USD to CNY 汇率
  timestamp: number;       // 缓存时间戳
  date: string;           // 日期（YYYY-MM-DD）
}

class ExchangeRateService {
  private cacheKey = 'exchange_rate_cache';
  private cacheExpiry = 24 * 60 * 60 * 1000; // 24小时过期
  private defaultRate = 7.2; // 默认汇率（如果API失败）

  // 获取汇率（USD to CNY）
  async getExchangeRate(date?: string): Promise<number> {
    const cacheDate = date || this.getTodayDate();
    
    // 先检查缓存
    const cached = this.getCachedRate(cacheDate);
    if (cached) {
      return cached.rate;
    }

    // 尝试从API获取
    try {
      const rate = await this.fetchExchangeRate();
      this.setCachedRate(cacheDate, rate);
      return rate;
    } catch (error) {
      console.error('Failed to fetch exchange rate:', error);
      // 如果API失败，使用缓存或默认值
      const cached = this.getCachedRate();
      return cached?.rate || this.defaultRate;
    }
  }

  // 从API获取汇率
  private async fetchExchangeRate(): Promise<number> {
    // 使用免费的汇率API（exchangerate-api.com）
    // 注意：这个API有免费额度限制，生产环境建议使用自己的API key
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    
    if (!response.ok) {
      throw new Error('Failed to fetch exchange rate');
    }

    const data = await response.json();
    const rate = data.rates?.CNY;
    
    if (!rate || typeof rate !== 'number') {
      throw new Error('Invalid exchange rate data');
    }

    return rate;
  }

  // 获取缓存的汇率
  private getCachedRate(date?: string): ExchangeRateCache | null {
    try {
      const cached = localStorage.getItem(this.cacheKey);
      if (!cached) return null;

      const cache: ExchangeRateCache = JSON.parse(cached);
      const cacheDate = date || this.getTodayDate();

      // 检查日期是否匹配
      if (cache.date !== cacheDate) {
        return null;
      }

      // 检查是否过期
      const now = Date.now();
      if (now - cache.timestamp > this.cacheExpiry) {
        return null;
      }

      return cache;
    } catch (error) {
      console.error('Failed to read exchange rate cache:', error);
      return null;
    }
  }

  // 设置缓存的汇率
  private setCachedRate(date: string, rate: number): void {
    try {
      const cache: ExchangeRateCache = {
        rate,
        timestamp: Date.now(),
        date
      };
      localStorage.setItem(this.cacheKey, JSON.stringify(cache));
    } catch (error) {
      console.error('Failed to cache exchange rate:', error);
    }
  }

  // 获取今天的日期字符串
  private getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  // 货币转换
  async convert(
    amount: number,
    from: Currency,
    to: Currency,
    date?: string
  ): Promise<number> {
    if (from === to) {
      return amount;
    }

    const rate = await this.getExchangeRate(date);

    if (from === 'USD' && to === 'CNY') {
      return amount * rate;
    } else if (from === 'CNY' && to === 'USD') {
      return amount / rate;
    }

    return amount;
  }

  // 批量转换（用于计算时统一货币）
  async convertToBaseCurrency(
    transactions: Array<{ amount: number; currency: Currency; date: string }>,
    baseCurrency: Currency
  ): Promise<number[]> {
    const convertedAmounts = await Promise.all(
      transactions.map(async (tx) => {
        if (tx.currency === baseCurrency) {
          return tx.amount;
        }
        return await this.convert(tx.amount, tx.currency, baseCurrency, tx.date);
      })
    );

    return convertedAmounts;
  }
}

export const exchangeRateService = new ExchangeRateService();
