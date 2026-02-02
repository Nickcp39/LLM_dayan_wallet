import CurrentCashCard from './CurrentCashCard';
import HealthScoreCard from './HealthScoreCard';
import LiquidAssetsCard from './LiquidAssetsCard';
import CashFlowCard from './CashFlowCard';
import AssetCashFlowCard from './AssetCashFlowCard';
import DebtDrainCard from './DebtDrainCard';

interface DashboardProps {
  userId: string;
}

const Dashboard = ({ userId }: DashboardProps) => {
  return (
    <div className="p-4 sm:p-6 space-y-4 pb-24">
      {/* 当前现金（自由资金）- 锚定 */}
      <CurrentCashCard userId={userId} />

      {/* 未来财富健康值（核心） */}
      <HealthScoreCard userId={userId} />

      {/* 可调配活动资产 */}
      <LiquidAssetsCard userId={userId} />

      {/* 现金流卡片 */}
      <CashFlowCard userId={userId} />

      {/* 资产现金流卡片 */}
      <AssetCashFlowCard userId={userId} />

      {/* 负债消耗卡片 */}
      <DebtDrainCard userId={userId} />
    </div>
  );
};

export default Dashboard;
