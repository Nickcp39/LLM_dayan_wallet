-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,           -- UUID
  email TEXT UNIQUE NOT NULL,
  created_at INTEGER DEFAULT (unixepoch())
);

-- 现金流记录表（扩展为5种类型）
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY,        -- 自增ID（与本地保持一致）
  user_id TEXT NOT NULL,         -- 强制多用户隔离
  type TEXT NOT NULL CHECK(type IN ('active_income', 'passive_income', 'hard_expense', 'flex_expense', 'asset_build')),
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('USD', 'CNY')), -- 货币类型
  date TEXT NOT NULL,            -- 日期（YYYY-MM-DD）
  updated_at INTEGER NOT NULL,   -- 最后修改时间戳（用于同步）
  created_at INTEGER DEFAULT (unixepoch()),
  -- 扩展字段
  recurring INTEGER DEFAULT 0,  -- 是否固定账单（0=false, 1=true）
  due_date INTEGER,              -- 扣款日（每月几号，1-31）
  asset_id INTEGER,              -- 关联资产ID
  debt_id INTEGER,               -- 关联负债ID
  trade_off_asset TEXT,          -- 消费博弈记录
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (asset_id) REFERENCES assets(id),
  FOREIGN KEY (debt_id) REFERENCES debts(id)
);

-- 资产清单表（现金流机器）
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,            -- 资产类型（股票/房产/债券/业务/技能等）
  monthly_cashflow REAL NOT NULL, -- 月度净现金流
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('USD', 'CNY')), -- 货币类型
  initial_investment REAL NOT NULL, -- 初始投入金额
  recovery_period INTEGER,       -- 回收周期（月）
  maintenance_cost REAL NOT NULL DEFAULT 0, -- 维护成本（月）
  cashflow_pattern TEXT,        -- 现金流模式
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 负债清单表（现金流吸血）
CREATE TABLE IF NOT EXISTS debts (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,           -- 负债类型（信用卡/房贷/车贷/消费贷）
  monthly_payment REAL NOT NULL, -- 月度还款额
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('USD', 'CNY')), -- 货币类型
  monthly_interest REAL NOT NULL, -- 月度利息
  minimum_payment REAL NOT NULL, -- 最低还款额
  interest_rate REAL NOT NULL,   -- 利率（年化百分比）
  due_date INTEGER,             -- 到期日/重定价节点（时间戳）
  purpose TEXT,                 -- 负债用途（买现金流资产/消费）
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 固定账单表（用于预测）
CREATE TABLE IF NOT EXISTS recurring_bills (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('hard_expense', 'flex_expense')),
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('USD', 'CNY')), -- 货币类型
  due_date INTEGER NOT NULL,    -- 扣款日（每月几号，1-31）
  auto_deduct INTEGER DEFAULT 0, -- 是否自动扣款（0=false, 1=true）
  can_reduce INTEGER DEFAULT 0,  -- 是否可削减（0=false, 1=true）
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 应急金表
CREATE TABLE IF NOT EXISTS emergency_fund (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,  -- 每个用户只有一条记录
  cash_reserve REAL NOT NULL DEFAULT 0, -- 可动用现金
  high_liquidity_assets REAL NOT NULL DEFAULT 0, -- 高流动性资产
  currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('USD', 'CNY')), -- 货币类型
  total_reserve REAL NOT NULL DEFAULT 0, -- 总应急金
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 就业风险系数表
CREATE TABLE IF NOT EXISTS p_keep (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,  -- 每个用户只有一条记录
  p_keep REAL NOT NULL CHECK(p_keep >= 0.0 AND p_keep <= 1.0), -- 0.0-1.0
  confidence TEXT NOT NULL CHECK(confidence IN ('high', 'medium', 'low')),
  industry_stability REAL,       -- 行业稳定性（-5% 到 +5%）
  company_status TEXT,           -- 公司状态
  personal_buffer TEXT,          -- 个人缓冲
  recent_signals TEXT,           -- 近期信号
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 用户设置表
CREATE TABLE IF NOT EXISTS user_settings (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,  -- 每个用户只有一条记录
  base_currency TEXT NOT NULL DEFAULT 'CNY' CHECK(base_currency IN ('USD', 'CNY')), -- 基础货币
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_user_date ON transactions(user_id, date);
CREATE INDEX IF NOT EXISTS idx_user_updated ON transactions(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_transactions_asset ON transactions(asset_id);
CREATE INDEX IF NOT EXISTS idx_transactions_debt ON transactions(debt_id);
CREATE INDEX IF NOT EXISTS idx_assets_user ON assets(user_id);
CREATE INDEX IF NOT EXISTS idx_debts_user ON debts(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_bills_user ON recurring_bills(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_bills_status ON recurring_bills(status, due_date);
CREATE INDEX IF NOT EXISTS idx_user_settings_user ON user_settings(user_id);

-- 同步元数据表（极简版：只存最后修改时间）
CREATE TABLE IF NOT EXISTS sync_meta (
  user_id TEXT PRIMARY KEY,
  last_local_update INTEGER NOT NULL,   -- 本地最后修改时间
  last_cloud_update INTEGER NOT NULL,  -- 云端最后修改时间
  FOREIGN KEY (user_id) REFERENCES users(id)
);
