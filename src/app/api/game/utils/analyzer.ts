import { UserDecision } from '../log-action/route'; // 💡 路径根据你的实际目录调整
// 💡 定义特征分析结果接口
export interface ExtractedFeatures {
  logicMatchRate: number;    // 逻辑一致性 (0-1)
  noiseFilterRate: number;   // 噪声过滤率 (0-1)
  avgHesitation: number;     // 平均犹豫时间 (ms)
  lossAversionCount: number; // 损失厌恶触发次数
}

export function extractFeatures(decisions: UserDecision[]): ExtractedFeatures {
  // 1. 过滤掉手动交易，专注于新闻反应决策
  const newsDecisions = decisions.filter(d => d.newsId !== "MANUAL_TRADE");
  
  // 2. 逻辑一致性计算
  const impactNews = newsDecisions.filter(d => Math.abs(d.newsImpact) > 0);
  const correctLogic = impactNews.filter(d => 
    (d.newsImpact > 0 && d.action === 'BUY') || 
    (d.newsImpact < 0 && d.action === 'SELL')
  ).length;

  // 3. 杂音过滤率计算
  const noiseNews = newsDecisions.filter(d => d.eventType === "NEUTRAL_NOISE");
  const filteredNoise = noiseNews.filter(d => d.action === 'STAY').length;

  // 4. 统计“损失厌恶”行为
  // 逻辑：亏损 > 15% 且遇到利空依然不卖
  const lossAversionEvents = decisions.filter(d => 
    d.pnlPercent < -0.15 && d.newsImpact < 0 && d.action === 'STAY'
  ).length;

  return {
    logicMatchRate: correctLogic / (impactNews.length || 1),
    noiseFilterRate: filteredNoise / (noiseNews.length || 1),
    avgHesitation: decisions.reduce((acc, d) => acc + d.hesitationMs, 0) / (decisions.length || 1),
    lossAversionCount: lossAversionEvents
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

  // 💡 逻辑 1：判定损失厌恶 (鸵鸟心态)
  if (features.lossAversionCount >= 3) {
    label = "忧郁的守望者";
    primaryBias = "损失厌恶 (Loss Aversion)";
    riskAppetite = 'Conservative';
  } 

  // 💡 逻辑 2：判定噪声敏感 (追涨杀跌)
  else if (features.noiseFilterRate < 0.4) {
    label = "直觉系赌徒";
    primaryBias = "确认偏差 (Confirmation Bias)";
    riskAppetite = 'Aggressive';
  }

  // 💡 逻辑 3：判定高逻辑型 (专业选手)
  else if (features.logicMatchRate > 0.8) {
    label = "理性的狙击手";
    primaryBias = "极度理性";
    riskAppetite = 'Rational';
  }

  return { label, primaryBias, riskAppetite };
}