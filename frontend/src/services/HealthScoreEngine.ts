// 健康值计算引擎

/**
 * 计算未来财富健康值（0-100分）
 * 
 * 基于：
 * 1. 被动收入覆盖率 (0-40分)
 * 2. 现金流安全边际 (0-30分)
 * 3. 应急金充足度 (0-20分)
 * 4. 风险加权安全边际 (0-10分)
 */
export function calculateHealthScore(
  passiveIncome: number,
  hardExpenses: number,
  cashFlowGap: number,
  runway: number,
  riskAdjustedMargin: number
): number {
  // 1. 被动收入覆盖率 (0-40分)
  let coverageScore = 0;
  if (hardExpenses > 0) {
    const coverageRatio = passiveIncome / hardExpenses;
    coverageScore = Math.min(40, coverageRatio * 40);
  }

  // 2. 现金流安全边际 (0-30分)
  let marginScore = 0;
  if (cashFlowGap > 0 && hardExpenses > 0) {
    marginScore = Math.min(30, (cashFlowGap / hardExpenses) * 30);
  }

  // 3. 应急金充足度 (0-20分)
  // 6个月应急金 = 满分20分
  const runwayScore = Math.min(20, (runway / 6) * 20);

  // 4. 风险加权安全边际 (0-10分)
  let riskScore = 0;
  if (riskAdjustedMargin > 0 && hardExpenses > 0) {
    riskScore = Math.min(10, (riskAdjustedMargin / hardExpenses) * 10);
  }

  const totalScore = coverageScore + marginScore + runwayScore + riskScore;
  return Math.round(Math.min(100, Math.max(0, totalScore)));
}

/**
 * 获取健康值状态标签
 */
export function getHealthStatusLabel(score: number): string {
  if (score >= 80) return '优秀';
  if (score >= 60) return '良好';
  if (score >= 40) return '一般';
  return '需关注';
}

/**
 * 获取健康值颜色类
 */
export function getHealthStatusColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-red-600';
}

/**
 * 获取健康值进度条颜色类
 */
export function getHealthProgressColor(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-yellow-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-red-500';
}
