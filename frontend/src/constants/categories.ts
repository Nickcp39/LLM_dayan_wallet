// 预设分类常量

// 收入分类
export const INCOME_CATEGORIES = [
  '工资',
  '兼职',
  '自雇收入',
  '业务收入',
  '股息',
  '利息',
  '租金收入',
  '版权收入',
  '其他收入'
] as const;

// 硬支出分类
export const HARD_EXPENSE_CATEGORIES = [
  '房租/按揭',
  '水电燃气',
  '基础口粮',
  '医疗保险',
  '车险',
  '债务最低还款',
  '必需交通',
  '其他硬支出'
] as const;

// 软支出分类
export const FLEX_EXPENSE_CATEGORIES = [
  '下馆子',
  '买衣服',
  '订阅会员',
  '娱乐',
  '旅行',
  '其他软支出'
] as const;

// 资产类型
export const ASSET_TYPES = [
  '股票',
  '房产（自住）',
  '房产（收租）',
  '债券',
  'BTC/加密货币',
  '黄金/贵金属',
  '业务/创业',
  '技能/证书',
  '车辆（资产）',
  '其他资产'
] as const;

// 负债类型
export const LIABILITY_TYPES = [
  '房贷',
  '车贷',
  '信用卡',
  '消费贷',
  '其他负债'
] as const;

// 所有分类类型
export type IncomeCategory = typeof INCOME_CATEGORIES[number];
export type HardExpenseCategory = typeof HARD_EXPENSE_CATEGORIES[number];
export type FlexExpenseCategory = typeof FLEX_EXPENSE_CATEGORIES[number];
export type AssetType = typeof ASSET_TYPES[number];
export type LiabilityType = typeof LIABILITY_TYPES[number];
