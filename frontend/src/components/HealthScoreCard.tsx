import { useState, useEffect } from 'react';
import { useFinancialData } from '../hooks/useFinancialData';
import { useHealthTrend } from '../hooks/useHealthTrend';
import {
  calculateHealthScore,
  getHealthStatusLabel,
  getHealthStatusColor,
  getHealthProgressColor
} from '../services/HealthScoreEngine';
import { getTrendDirection } from '../services/HealthTrendEngine';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { db, SeedAsset } from '../db/database';
import { formatCurrency } from '../utils/currency';

interface HealthScoreCardProps {
  userId: string;
}

type TimeRange = 1 | 5 | 10; // 1年、5年、10年

const HealthScoreCard = ({ userId }: HealthScoreCardProps) => {
  const [timeRange, setTimeRange] = useState<TimeRange>(1);
  const [showSettings, setShowSettings] = useState(false);
  const [showSeedForm, setShowSeedForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | undefined>();
  const [seedAssets, setSeedAssets] = useState<SeedAsset[]>([]);

  const {
    passiveIncome,
    hardExpenses,
    cashFlowGap,
    runway,
    riskAdjustedMargin,
    baseCurrency,
    loading
  } = useFinancialData(userId);

  // 根据选择的时间范围计算月份数
  const months = timeRange * 12;
  const { historicalPoints, futurePoints, loading: trendLoading } = useHealthTrend(userId, months);

  // 加载种子资产
  useEffect(() => {
    const loadSeedAssets = async () => {
      try {
        const assets = await db.seedAssets
          .where('userId').equals(userId)
          .toArray();
        setSeedAssets(assets);
      } catch (error) {
        console.error('Failed to load seed assets:', error);
      }
    };
    loadSeedAssets();
    
    // 监听数据库变化
    const interval = setInterval(loadSeedAssets, 2000);
    return () => clearInterval(interval);
  }, [userId]);

  if (loading || trendLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  // 处理 runway 为 Infinity 的情况
  const runwayValue = runway === Infinity || runway < 0 ? 12 : Math.min(runway, 12);
  
  const healthScore = calculateHealthScore(
    passiveIncome,
    hardExpenses,
    cashFlowGap,
    runwayValue,
    riskAdjustedMargin
  );

  const statusLabel = getHealthStatusLabel(healthScore);
  const statusColor = getHealthStatusColor(healthScore);
  const progressColor = getHealthProgressColor(healthScore);

  // 合并历史数据和未来预测数据，并添加预测准确度（时间越远越淡）
  const allPoints = [
    ...historicalPoints.map((p) => ({ 
      ...p, 
      type: 'historical' as const,
      confidence: 1.0, // 历史数据100%准确
      opacity: 1.0
    })),
    ...futurePoints.map((p, index) => {
      // 预测准确度：时间越远，准确度越低
      // 第一个月：90%，之后每月递减5%，最低30%
      const confidence = Math.max(0.3, 0.9 - (index * 0.05));
      return {
        ...p,
        type: 'future' as const,
        confidence,
        opacity: confidence // 透明度 = 准确度
      };
    })
  ];

  // 调试信息
  console.log('📈 HealthScoreCard 渲染数据:', {
    userId,
    timeRange,
    months,
    historicalPoints: historicalPoints.length,
    futurePoints: futurePoints.length,
    allPoints: allPoints.length,
    hasCashFlow: historicalPoints.some(p => p.cashFlow !== undefined),
    hasAssetValue: allPoints.some(p => p.assetValue !== undefined),
    loading,
    trendLoading
  });
  
  // 如果数据为空，输出更详细的调试信息
  if (historicalPoints.length === 0 && futurePoints.length === 0 && !loading && !trendLoading) {
    console.warn('⚠️ 警告：健康趋势数据为空，可能的原因：');
    console.warn('1. 没有交易数据');
    console.warn('2. userId不匹配');
    console.warn('3. 数据计算失败');
    console.warn('请检查控制台是否有错误信息');
  }

  // 为每个数据点添加种子资产变现信息
  const pointsWithSeeds = allPoints.map(point => {
    const pointDate = new Date(point.date);
    const pointMonth = pointDate.getMonth() + 1;
    const pointYear = pointDate.getFullYear();
    
    // 找到该月预期的种子资产变现（补给包）
    const monthSeeds = seedAssets.filter(seed => {
      if (!seed.expectedSaleDate) return false;
      const saleDate = new Date(seed.expectedSaleDate);
      return saleDate.getMonth() + 1 === pointMonth && saleDate.getFullYear() === pointYear;
    });
    
    return {
      ...point,
      seeds: monthSeeds
    };
  });

  // 计算趋势方向
  const trendDirection = getTrendDirection(historicalPoints, futurePoints);
  const trendIcon = trendDirection === 'up' ? '📈' : trendDirection === 'down' ? '📉' : '➡️';
  const trendText = trendDirection === 'up' ? '上升趋势' : trendDirection === 'down' ? '下降趋势' : '平稳';

  // 获取图表高度（根据时间范围调整）
  const chartHeight = timeRange === 1 ? 250 : timeRange === 5 ? 300 : 350;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">未来财富健康值</h2>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {showSettings ? '收起' : '设置'}
        </button>
      </div>

      {/* 时间范围选择 */}
      {showSettings && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            时间范围
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setTimeRange(1)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                timeRange === 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              1年
            </button>
            <button
              onClick={() => setTimeRange(5)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                timeRange === 5
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              5年
            </button>
            <button
              onClick={() => setTimeRange(10)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                timeRange === 10
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              10年
            </button>
          </div>
        </div>
      )}
      
      {/* 当前健康值分数 */}
      <div className="text-center mb-4">
        <div className={`text-4xl font-bold ${statusColor} mb-1`}>
          {healthScore}
        </div>
        <div className={`text-sm font-medium ${statusColor} mb-2`}>
          {statusLabel}
        </div>
        <div className="text-xs text-gray-500">
          {trendIcon} {trendText} · 未来{timeRange}年走势
        </div>
      </div>

      {/* 健康值趋势图 */}
      <div className="mt-4 mb-6">
        <h3 className="text-sm font-medium text-gray-700 mb-2">健康值趋势</h3>
        {allPoints.length > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <LineChart data={pointsWithSeeds}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="label" 
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  angle={timeRange > 1 ? -45 : 0}
                  textAnchor={timeRange > 1 ? 'end' : 'middle'}
                  height={timeRange > 1 ? 60 : 30}
                />
                <YAxis 
                  domain={[0, 100]}
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  label={{ value: '健康值', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={(value: number | undefined) => {
                    if (value === undefined) return '';
                    return `${value}分`;
                  }}
                  labelFormatter={(label) => `时间: ${label}`}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    padding: '8px'
                  }}
                />
                <ReferenceLine 
                  y={healthScore} 
                  stroke="#3b82f6" 
                  strokeDasharray="2 2" 
                  label={{ value: '当前', position: 'right' }}
                />
                {/* 历史数据线（实线，蓝色） */}
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={(props: any) => {
                    const seeds = props.payload?.seeds || [];
                    if (seeds.length > 0) {
                      return <circle cx={props.cx} cy={props.cy} r={6} fill="#f59e0b" stroke="#fff" strokeWidth={2} />;
                    }
                    return <circle cx={props.cx} cy={props.cy} r={4} fill="#3b82f6" />;
                  }}
                  data={pointsWithSeeds.filter(p => p.type === 'historical')}
                  name="历史"
                  connectNulls
                />
                {/* 未来预测线（绿色，渐淡） */}
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={(props: any) => {
                    const opacity = props.payload?.opacity || 0.3;
                    const seeds = props.payload?.seeds || [];
                    if (seeds.length > 0) {
                      return <circle cx={props.cx} cy={props.cy} r={6} fill="#f59e0b" stroke="#fff" strokeWidth={2} />;
                    }
                    return <circle cx={props.cx} cy={props.cy} r={4} fill={`rgba(16, 185, 129, ${opacity})`} />;
                  }}
                  data={pointsWithSeeds.filter(p => p.type === 'future')}
                  name="预测"
                  connectNulls
                  strokeOpacity={0.8}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5 bg-blue-500"></div>
                <span>历史</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5 bg-green-500 border-dashed border-t-2"></div>
                <span>预测（颜色越淡准确度越低）</span>
              </div>
              {timeRange === 1 && (
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                  <span>种子资产变现（补给包）</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <div className="text-center">
              <div className="text-gray-400 text-lg mb-2">📊</div>
              <div className="text-gray-500 text-sm">暂无数据，添加交易后显示趋势图</div>
            </div>
          </div>
        )}
      </div>

      {/* 真实现金流趋势图 */}
      <div className="mt-6 mb-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">真实现金流（被动收入 - 硬支出）</h3>
        {historicalPoints.length > 0 && historicalPoints.some(p => p.cashFlow !== undefined) ? (
          <>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <LineChart data={historicalPoints.filter(p => p.cashFlow !== undefined)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="label" 
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  angle={timeRange > 1 ? -45 : 0}
                  textAnchor={timeRange > 1 ? 'end' : 'middle'}
                  height={timeRange > 1 ? 60 : 30}
                />
                <YAxis 
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  label={{ value: '现金流', angle: -90, position: 'insideLeft' }}
                  tickFormatter={(value) => formatCurrency(value, baseCurrency)}
                />
                <Tooltip 
                  formatter={(value: number | undefined) => {
                    if (value === undefined) return '';
                    return formatCurrency(value, baseCurrency);
                  }}
                  labelFormatter={(label) => `时间: ${label}`}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    padding: '8px'
                  }}
                />
                <ReferenceLine 
                  y={0} 
                  stroke="#9ca3af" 
                  strokeDasharray="2 2" 
                  label={{ value: '收支平衡', position: 'right' }}
                />
                {/* 真实现金流线（实线，蓝色） */}
                <Line 
                  type="monotone" 
                  dataKey="cashFlow" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={(props: any) => {
                    return <circle cx={props.cx} cy={props.cy} r={4} fill="#3b82f6" />;
                  }}
                  name="真实现金流"
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5 bg-blue-500"></div>
                <span>真实现金流（被动收入 - 硬支出）</span>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">暂无现金流数据</div>
        )}
      </div>

      {/* 资产变化趋势图 */}
      <div className="mt-6 mb-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">资产变化（初始本金 + 累积现金流）</h3>
        {allPoints.length > 0 && allPoints.some(p => p.assetValue !== undefined) ? (
          <>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <LineChart data={pointsWithSeeds.filter(p => p.assetValue !== undefined)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="label" 
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  angle={timeRange > 1 ? -45 : 0}
                  textAnchor={timeRange > 1 ? 'end' : 'middle'}
                  height={timeRange > 1 ? 60 : 30}
                />
                <YAxis 
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ fill: '#6b7280' }}
                  label={{ value: '资产值', angle: -90, position: 'insideLeft' }}
                  tickFormatter={(value) => formatCurrency(value, baseCurrency)}
                />
                <Tooltip 
                  formatter={(value: number | undefined) => {
                    if (value === undefined) return '';
                    return formatCurrency(value, baseCurrency);
                  }}
                  labelFormatter={(label) => `时间: ${label}`}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    padding: '8px'
                  }}
                />
                {/* 历史资产值线（实线，蓝色） */}
                <Line 
                  type="monotone" 
                  dataKey="assetValue" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={(props: any) => {
                    return <circle cx={props.cx} cy={props.cy} r={4} fill="#3b82f6" />;
                  }}
                  data={pointsWithSeeds.filter(p => p.type === 'historical' && p.assetValue !== undefined)}
                  name="历史资产值"
                  connectNulls
                />
                {/* 未来预测资产值线（绿色，渐淡） */}
                <Line 
                  type="monotone" 
                  dataKey="assetValue" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={(props: any) => {
                    const opacity = props.payload?.opacity || 0.3;
                    return <circle cx={props.cx} cy={props.cy} r={4} fill={`rgba(16, 185, 129, ${opacity})`} />;
                  }}
                  data={pointsWithSeeds.filter(p => p.type === 'future' && p.assetValue !== undefined)}
                  name="预测资产值"
                  connectNulls
                  strokeOpacity={0.8}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5 bg-blue-500"></div>
                <span>历史资产值</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5 bg-green-500 border-dashed border-t-2"></div>
                <span>预测资产值</span>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">暂无资产数据</div>
        )}
      </div>

      {/* 种子资产列表（1年视图时显示） */}
      {timeRange === 1 && (
        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-gray-700">种子资产（预期补给包）</h3>
            <button
              onClick={() => {
                setSelectedDate(undefined);
                setShowSeedForm(true);
              }}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              + 添加种子资产
            </button>
          </div>
          {seedAssets.length > 0 ? (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {seedAssets
                .filter(seed => {
                  if (!seed.expectedSaleDate) return false;
                  const saleDate = new Date(seed.expectedSaleDate);
                  const now = new Date();
                  const oneYearLater = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
                  return saleDate >= now && saleDate <= oneYearLater;
                })
                .sort((a, b) => {
                  const dateA = a.expectedSaleDate ? new Date(a.expectedSaleDate).getTime() : 0;
                  const dateB = b.expectedSaleDate ? new Date(b.expectedSaleDate).getTime() : 0;
                  return dateA - dateB;
                })
                .map((seed) => {
                  const saleDate = seed.expectedSaleDate ? new Date(seed.expectedSaleDate) : null;
                  const month = saleDate ? saleDate.getMonth() + 1 : null;
                  
                  return (
                    <div
                      key={seed.id}
                      className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded hover:bg-gray-100"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-gray-800">{seed.name}</div>
                        <div className="text-gray-500">
                          {month ? `${month}月预期变现` : '无卖出计划'} · 
                          {seed.expectedSaleAmount 
                            ? formatCurrency(seed.expectedSaleAmount, seed.expectedSaleCurrency || seed.currency)
                            : '未设定'}
                          {seed.confidence < 1.0 && ` · ${Math.round(seed.confidence * 100)}%概率`}
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          if (seed.id && window.confirm('确定要删除这个种子资产吗？')) {
                            await db.seedAssets.delete(seed.id);
                            const assets = await db.seedAssets.where('userId').equals(userId).toArray();
                            setSeedAssets(assets);
                          }
                        }}
                        className="text-red-600 hover:text-red-800 ml-2 px-2 py-1"
                      >
                        删除
                      </button>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-400 text-sm">
              暂无种子资产
              <button
                onClick={() => {
                  setSelectedDate(undefined);
                  setShowSeedForm(true);
                }}
                className="ml-2 text-blue-600 hover:text-blue-800"
              >
                添加一个
              </button>
            </div>
          )}
        </div>
      )}

      {/* 健康度进度条 */}
      <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mt-4">
        <div
          className={`h-full ${progressColor} transition-all duration-500`}
          style={{ width: `${healthScore}%` }}
        />
      </div>

      {/* 说明文字 */}
      <p className="text-xs text-gray-500 mt-3 text-center">
        基于被动收入覆盖率、现金流安全边际、应急金充足度、风险加权安全边际
        {timeRange > 1 && ` · 假设未来${timeRange}年不失业`}
      </p>

      {/* 种子资产表单（通过 QuickAddForm 的"种子资产"入口添加） */}
    </div>
  );
};

export default HealthScoreCard;
