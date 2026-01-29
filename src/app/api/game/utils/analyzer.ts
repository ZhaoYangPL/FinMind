import { UserDecision } from '@/app/types/game';

// 💡 定义特征分析结果接口
export interface ExtractedFeatures {
  logicMatchRate: number;    // 逻辑一致性 (0-1)
  noiseFilterRate: number;   // 噪声过滤率 (0-1)
  avgHesitation: number;     // 平均犹豫时间 (ms)
  lossAversionCount: number; // 损失厌恶触发次数
  manualTradeCount: number;  // 手动交易次数
  totalReturnRate?: number;  // 总收益率 (需要外部传入或估算)
}

export function extractFeatures(decisions: UserDecision[]): ExtractedFeatures {
  // 1. 区分手动交易和新闻决策
  const manualDecisions = decisions.filter(d => d.newsId === "MANUAL_TRADE");
  const newsDecisions = decisions.filter(d => d.newsId !== "MANUAL_TRADE");
  
  // 2. 逻辑一致性计算
  const impactNews = newsDecisions.filter(d => Math.abs(d.newsImpact) > 0);
  const correctLogic = impactNews.filter(d => 
    (d.newsImpact > 0 && d.action === 'BUY') || 
    (d.newsImpact < 0 && d.action === 'SELL')
  ).length;

  // 3. 杂音过滤率计算
  const noiseNews = newsDecisions.filter(d => d.eventType === "NEUTRAL_NOISE");
  // 💡 修复：如果没有杂音事件，默认为 1.0 (完美过滤)，而不是 0
  const filteredNoise = noiseNews.filter(d => d.action === 'STAY').length;
  const noiseFilterRate = noiseNews.length > 0 ? filteredNoise / noiseNews.length : 1.0;

  // 4. 统计“损失厌恶”行为
  // 逻辑：亏损 > 12% (降低阈值) 且遇到利空依然不卖
  const lossAversionEvents = decisions.filter(d => 
    d.pnlPercent < -0.12 && d.newsImpact < 0 && d.action === 'STAY'
  ).length;

  return {
    logicMatchRate: impactNews.length > 0 ? correctLogic / impactNews.length : 0.5,
    noiseFilterRate: noiseFilterRate,
    avgHesitation: decisions.reduce((acc, d) => acc + d.hesitationMs, 0) / (decisions.length || 1),
    lossAversionCount: lossAversionEvents,
    manualTradeCount: manualDecisions.length
  };
}

// 💡 定义最终生成的性格画像结构
export interface PersonalityProfile {
  label: string;             // 性格标签 (如：抄底狂人)
  primaryBias: string;       // 核心认知偏差 (如：损失厌恶)
  riskAppetite: 'Aggressive' | 'Conservative' | 'Rational'; // 风险偏好
}

export function generateProfile(features: ExtractedFeatures): PersonalityProfile {
  let label = "稳健的观察者";
  let primaryBias = "无明显偏差";
  let riskAppetite: 'Aggressive' | 'Conservative' | 'Rational' = 'Rational';

  // 优先级逻辑调整：

  // 1. 损失厌恶 (最显著的心理缺陷)
  if (features.lossAversionCount >= 2) {
    label = "忧郁的守望者";
    primaryBias = "损失厌恶 (Loss Aversion)";
    riskAppetite = 'Conservative';
  } 
  
  // 2. K线实战派 (手动交易活跃) -> 💡 优先级提升，防止被“理性狙击手”覆盖
  else if (features.manualTradeCount > 4) {
    label = "K线实战派";
    primaryBias = "过度自信 (Overconfidence)"; 
    riskAppetite = 'Aggressive';
  }

  // 3. 理性的狙击手 (逻辑一致性极高且手动操作少)
  // 💡 增加限制：只有手动操作少的人才配叫狙击手
  else if (features.logicMatchRate > 0.75 && features.manualTradeCount <= 4) {
    label = "理性的狙击手";
    primaryBias = "极度理性";
    riskAppetite = 'Rational';
  }

  // 4. 噪声敏感 (容易被忽悠)
  else if (features.noiseFilterRate < 0.4) {
    label = "直觉系赌徒";
    primaryBias = "确认偏差 (Confirmation Bias)";
    riskAppetite = 'Aggressive';
  }
  
  // 5. 犹豫不决 (决策慢)
  else if (features.avgHesitation > 8000) {
    label = "深思熟虑的思想家";
    primaryBias = "分析瘫痪 (Analysis Paralysis)";
    riskAppetite = 'Conservative';
  }

  return { label, primaryBias, riskAppetite };
}