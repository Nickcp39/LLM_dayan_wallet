import Dexie, { Table } from 'dexie';

// 交易类型：5种现金流类型
export type TransactionType = 
  | 'active_income'      // 主动收入（工资、兼职、自雇、业务收入）
  | 'passive_income'     // 被动收入（股息、利息、租金净额、版权）
  | 'hard_expense'       // 硬支出（房租、水电、基础口粮、保险、债务最低还款）
  | 'flex_expense'       // 软支出（下馆子、买衣服、订阅会员、娱乐、旅行）
  | 'asset_build';       // 资产购入（股票定投、基金定投、业务投入、学习投资）

export interface Transaction {
  id?: number;                    // 自增ID（Dexie 自动生成）
  userId: string;                 // 用户ID（多用户隔离）
  type: TransactionType;          // 5种现金流类型
  category: string;               // 类别（如：房租收入、房贷支出）
  amount: number;                 // 金额（现金流）
  currency: 'USD' | 'CNY';       // 货币类型（美元或人民币）
  date: string;                   // 日期（YYYY-MM-DD）
  updatedAt: number;             // 最后修改时间戳（用于同步判断）
  // 扩展字段
  recurring?: boolean;            // 是否固定账单（用于预测，向后兼容）
  is_recurring?: boolean;         // 是否周期性（一次性/周期性）
  recurringPeriod?: 'monthly' | 'weekly' | 'yearly'; // 周期频率（每月/每周/每年）
  dueDate?: number;               // 扣款日（每月几号，1-31）
  assetId?: number;               // 关联资产ID（可选）
  debtId?: number;                // 关联负债ID（可选）
  tradeOffAsset?: string;         // 消费博弈记录（FLEX支出可选）
  note?: string;                  // 备注（如：具体会员名称、具体项目等）
  activityType?: 'operating' | 'investing' | 'financing' | 'transfer' | 'commitment'; // 活动类型（对应现金流表分类）
}

// 资产清单（现金流机器）
export interface Asset {
  id?: number;
  userId: string;
  name: string;                   // 资产名称
  type: string;                   // 资产类型（股票/房产/债券/业务/技能等）
  monthlyCashflow: number;        // 月度净现金流（收入 - 维护成本）
  currency: 'USD' | 'CNY';       // 货币类型
  initialInvestment: number;      // 初始投入金额
  recoveryPeriod?: number;        // 回收周期（月）
  maintenanceCost: number;         // 维护成本（月）
  cashflowPattern?: string;       // 现金流模式（持续正现金流/波动/长期先流出后流入）
  createdAt: number;
  updatedAt: number;
}

// 负债清单（现金流吸血）
export interface Debt {
  id?: number;
  userId: string;
  name: string;                   // 负债名称
  type: string;                   // 负债类型（信用卡/房贷/车贷/消费贷）
  monthlyPayment: number;         // 月度还款额（利息 + 本金）
  currency: 'USD' | 'CNY';       // 货币类型
  monthlyInterest: number;         // 月度利息
  minimumPayment: number;          // 最低还款额
  interestRate: number;            // 利率（年化百分比）
  dueDate?: number;               // 到期日/重定价节点（时间戳）
  purpose?: string;               // 负债用途（买现金流资产/消费）
  createdAt: number;
  updatedAt: number;
}

// 固定账单（用于预测）
export interface RecurringBill {
  id?: number;
  userId: string;
  name: string;                   // 账单名称（如"房租"、"保险"）
  category: 'hard_expense' | 'flex_expense';
  amount: number;                 // 金额
  currency: 'USD' | 'CNY';       // 货币类型
  dueDate: number;                // 扣款日（每月几号，1-31）
  autoDeduct: boolean;            // 是否自动扣款
  canReduce: boolean;             // 是否可削减
  status: 'active' | 'inactive';  // 状态
  createdAt: number;
  updatedAt: number;
}

// 应急金
export interface EmergencyFund {
  id?: number;
  userId: string;
  cashReserve: number;            // 可动用现金
  highLiquidityAssets: number;     // 高流动性资产（如货币基金）
  currency: 'USD' | 'CNY';       // 货币类型
  totalReserve: number;            // 总应急金 = cashReserve + highLiquidityAssets
  updatedAt: number;
}

// 就业风险系数
export interface PKeep {
  id?: number;
  userId: string;
  pKeep: number;                  // 0.0-1.0（下个月不失业概率）
  confidence: 'high' | 'medium' | 'low';  // 置信度
  factors?: {                      // 影响因素（可选）
    industryStability?: number;    // 行业稳定性（-5% 到 +5%）
    companyStatus?: string;        // 公司状态
    personalBuffer?: string;       // 个人缓冲（试用期/签证/合同类型）
    recentSignals?: string;        // 近期信号
  };
  updatedAt: number;
}

// 种子资产（Seed Asset / 预期变现资产）
// 用于存放"希望"，只有明确用来"生钱"或"未来变现"时才使用
export interface SeedAsset {
  id?: number;
  userId: string;
  name: string;                   // 资产名称（如"BTC"、"黄金"、"车"）
  type: string;                   // 资产类型
  initialCost: number;            // 初始成本（买入时扣钱）
  currency: 'USD' | 'CNY';       // 货币类型
  expectedSaleDate?: string;     // 预期卖出日期（YYYY-MM-DD，可选）
  expectedSaleAmount?: number;    // 预期卖出金额（未来补给包）
  expectedSaleCurrency?: 'USD' | 'CNY'; // 预期卖出货币
  confidence: number;             // 变现概率（0.0-1.0）
  note?: string;                  // 备注
  createdAt: number;
  updatedAt: number;
}

// 用户设置
export interface UserSettings {
  id?: number;
  userId: string;
  baseCurrency: 'USD' | 'CNY';    // 基础货币（用于统一结算）
  updatedAt: number;
}

export class MyDatabase extends Dexie {
  transactions!: Table<Transaction>;
  assets!: Table<Asset>;
  debts!: Table<Debt>;
  recurringBills!: Table<RecurringBill>;
  emergencyFund!: Table<EmergencyFund>;
  pKeep!: Table<PKeep>;
  seedAssets!: Table<SeedAsset>;
  userSettings!: Table<UserSettings>;

  constructor() {
    super('RichDadDB');
    
    // 版本1：原始schema（向后兼容）
    this.version(1).stores({
      transactions: '++id, userId, type, date, updatedAt'
    });

    // 版本2：扩展schema（添加新表和字段）
    this.version(2).stores({
      transactions: '++id, userId, type, date, updatedAt, assetId, debtId',
      assets: '++id, userId, updatedAt',
      debts: '++id, userId, updatedAt',
      recurringBills: '++id, userId, status, dueDate',
      emergencyFund: '++id, userId',
      pKeep: '++id, userId'
    }).upgrade(tx => {
      // 数据迁移：将旧数据迁移到新schema
      return tx.table('transactions').toCollection().modify(transaction => {
        // 将旧的 essential_expense 映射为 hard_expense（保守处理）
        if (transaction.type === 'essential_expense') {
          transaction.type = 'hard_expense' as TransactionType;
        }
        // 添加新字段的默认值
        transaction.recurring = false;
      });
    });

    // 版本3：添加货币支持
    this.version(3).stores({
      transactions: '++id, userId, type, date, updatedAt, assetId, debtId',
      assets: '++id, userId, updatedAt',
      debts: '++id, userId, updatedAt',
      recurringBills: '++id, userId, status, dueDate',
      emergencyFund: '++id, userId',
      pKeep: '++id, userId',
      userSettings: '++id, userId'
    }).upgrade(tx => {
      // 数据迁移：为旧交易添加默认货币
      return tx.table('transactions').toCollection().modify(transaction => {
        if (!transaction.currency) {
          transaction.currency = 'CNY'; // 默认人民币
        }
      });
    });

    // 版本4：为所有实体添加货币支持
    this.version(4).stores({
      transactions: '++id, userId, type, date, updatedAt, assetId, debtId',
      assets: '++id, userId, updatedAt',
      debts: '++id, userId, updatedAt',
      recurringBills: '++id, userId, status, dueDate',
      emergencyFund: '++id, userId',
      pKeep: '++id, userId',
      userSettings: '++id, userId'
    }).upgrade(tx => {
      // 数据迁移：为所有实体添加默认货币
      return Promise.all([
        tx.table('assets').toCollection().modify(asset => {
          if (!asset.currency) {
            asset.currency = 'CNY';
          }
        }),
        tx.table('debts').toCollection().modify(debt => {
          if (!debt.currency) {
            debt.currency = 'CNY';
          }
        }),
        tx.table('recurringBills').toCollection().modify(bill => {
          if (!bill.currency) {
            bill.currency = 'CNY';
          }
        }),
        tx.table('emergencyFund').toCollection().modify(fund => {
          if (!fund.currency) {
            fund.currency = 'CNY';
          }
        })
      ]);
    });

    // 版本5：添加 is_recurring 字段
    this.version(5).stores({
      transactions: '++id, userId, type, date, updatedAt, assetId, debtId',
      assets: '++id, userId, updatedAt',
      debts: '++id, userId, updatedAt',
      recurringBills: '++id, userId, status, dueDate',
      emergencyFund: '++id, userId',
      pKeep: '++id, userId',
      userSettings: '++id, userId'
    }).upgrade(tx => {
      // 数据迁移：将 recurring 映射到 is_recurring
      return tx.table('transactions').toCollection().modify(transaction => {
        if (transaction.is_recurring === undefined) {
          // 如果 is_recurring 未定义，使用 recurring 的值
          transaction.is_recurring = transaction.recurring || false;
        }
      });
    });

    // 版本6：添加 seedAssets 表（种子资产）
    this.version(6).stores({
      transactions: '++id, userId, type, date, updatedAt, assetId, debtId',
      assets: '++id, userId, updatedAt',
      debts: '++id, userId, updatedAt',
      recurringBills: '++id, userId, status, dueDate',
      emergencyFund: '++id, userId',
      pKeep: '++id, userId',
      seedAssets: '++id, userId, expectedSaleDate',
      userSettings: '++id, userId'
    });
  }
}

export const db = new MyDatabase();

// 初始化数据库（只在应用启动时调用一次）
// Dexie会自动处理数据库打开，不需要每次操作都检查
export async function initDatabase(): Promise<void> {
  try {
    // 打开数据库（如果已打开会直接返回，未打开会自动执行迁移）
    await db.open();
    
    // 验证所有必需的表都存在
    const requiredTables = [
      'transactions', 'assets', 'debts', 'recurringBills',
      'emergencyFund', 'pKeep', 'seedAssets', 'userSettings'
    ];
    
    const missingTables: string[] = [];
    for (const tableName of requiredTables) {
      try {
        const table = db.table(tableName);
        if (!table) {
          missingTables.push(tableName);
        }
      } catch (e) {
        missingTables.push(tableName);
      }
    }
    
    if (missingTables.length > 0) {
      console.error('Missing tables:', missingTables);
      throw new Error(`数据库表缺失: ${missingTables.join(', ')}`);
    }
    
    console.log('Database initialized successfully, version:', db.verno);
    console.log('All tables verified:', requiredTables);
    
  } catch (error) {
    console.error('Database initialization failed:', error);
    
    // 如果是表缺失错误，重建数据库
    if (error instanceof Error && (
      error.message.includes('object stores was not found') ||
      error.message.includes('NotFoundError') ||
      error.message.includes('数据库表缺失')
    )) {
      try {
        console.log('Attempting to recreate database...');
        // 关闭数据库（如果打开）
        if (db.isOpen()) {
          db.close();
        }
        // 删除旧数据库
        await db.delete();
        // 重新打开（会创建新数据库并执行所有迁移）
        await db.open();
        
        // 再次验证表
        const requiredTables = [
          'transactions', 'assets', 'debts', 'recurringBills',
          'emergencyFund', 'pKeep', 'seedAssets', 'userSettings'
        ];
        for (const tableName of requiredTables) {
          const table = db.table(tableName);
          if (!table) {
            throw new Error(`表 ${tableName} 重建后仍然缺失`);
          }
        }
        
        console.log('Database recreated successfully, version:', db.verno);
      } catch (recreateError) {
        console.error('Failed to recreate database:', recreateError);
        throw new Error(`数据库初始化失败: ${recreateError instanceof Error ? recreateError.message : '未知错误'}。请清除浏览器IndexedDB数据后重试。`);
      }
    } else {
      throw error;
    }
  }
}

// 获取用户设置（带默认值）
export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  // 确保数据库已打开
  if (!db.isOpen()) {
    await db.open();
  }
  try {
    return await db.userSettings.where('userId').equals(userId).first() || null;
  } catch (error) {
    console.error('Failed to get user settings:', error);
    return null;
  }
}

// 同步元数据（简化版）
export interface SyncMeta {
  userId: string;
  lastLocalUpdate: number;        // 本地最后修改时间
  lastCloudUpdate: number;         // 云端最后修改时间
}
