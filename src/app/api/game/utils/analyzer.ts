import { UserDecision } from '@/app/types/game';

// 💡 定义特征分析结果接口
export interface ExtractedFeatures {
  logicMatchRate: number;        // 逻辑一致性 (0-1)
  noiseFilterRate: number;       // 噪声过滤率 (0-1)
  avgHesitation: number;         // 平均犹豫时间 (ms)
  lossAversionCount: number;     // 损失厌恶触发次数
  manualTradeCount: number;      // 手动交易次数
  totalReturnRate?: number;      // 总收益率 (需要外部传入或估算)
  
  // 新增维度
  profitTakingCount: number;     // 止盈次数（盈利时卖出）
  maxSingleLoss: number;         // 单笔最大亏损比例
  winRate: number;               // 胜率 (0-1)
  avgProfitWhenWin: number;      // 盈利时平均收益率
  avgLossWhenLose: number;       // 亏损时平均亏损率
  newsReactionSpeed: number;     // 新闻反应速度 (ms，越小越快)
  fomoCount: number;             // 追涨次数（高位买入）
  panicSellCount: number;        // 恐慌抛售次数（低位卖出）
}

export function extractFeatures(decisions: UserDecision[]): ExtractedFeatures {
  if (decisions.length === 0) {
    return {
      logicMatchRate: 0.5,
      noiseFilterRate: 0.5,
      avgHesitation: 5000,
      lossAversionCount: 0,
      manualTradeCount: 0,
      profitTakingCount: 0,
      maxSingleLoss: 0,
      winRate: 0.5,
      avgProfitWhenWin: 0,
      avgLossWhenLose: 0,
      newsReactionSpeed: 5000,
      fomoCount: 0,
      panicSellCount: 0
    };
  }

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
  const filteredNoise = noiseNews.filter(d => d.action === 'STAY').length;
  const noiseFilterRate = noiseNews.length > 0 ? filteredNoise / noiseNews.length : 1.0;

  // 4. 统计"损失厌恶"行为（亏损 > 12% 且遇到利空依然不卖）
  const lossAversionEvents = decisions.filter(d => 
    d.pnlPercent < -0.12 && d.newsImpact < 0 && d.action === 'STAY'
  ).length;

  // 5. 止盈次数（盈利时卖出）
  const profitTakingEvents = decisions.filter(d => 
    d.pnlPercent > 0.08 && d.action === 'SELL'
  ).length;

  // 6. 单笔最大亏损
  const maxLoss = decisions.length > 0 
    ? Math.min(...decisions.map(d => d.pnlPercent || 0))
    : 0;

  // 7. 胜率计算（盈利交易占比）
  const profitableTrades = decisions.filter(d => (d.pnl || 0) > 0).length;
  const winRate = decisions.length > 0 ? profitableTrades / decisions.length : 0.5;

  // 8. 盈利时平均收益率
  const winningTrades = decisions.filter(d => (d.pnl || 0) > 0);
  const avgProfit = winningTrades.length > 0
    ? winningTrades.reduce((acc, d) => acc + (d.pnlPercent || 0), 0) / winningTrades.length
    : 0;

  // 9. 亏损时平均亏损率
  const losingTrades = decisions.filter(d => (d.pnl || 0) < 0);
  const avgLoss = losingTrades.length > 0
    ? losingTrades.reduce((acc, d) => acc + (d.pnlPercent || 0), 0) / losingTrades.length
    : 0;

  // 10. 新闻反应速度（针对新闻决策的平均犹豫时间）
  const newsReactionTime = newsDecisions.length > 0
    ? newsDecisions.reduce((acc, d) => acc + d.hesitationMs, 0) / newsDecisions.length
    : 5000;

  // 11. 追涨次数（高位买入 - 新闻利好但价格已上涨后的买入）
  const fomoEvents = decisions.filter(d => 
    d.newsImpact > 0 && d.action === 'BUY' && (d.pnlPercent || 0) < -0.05
  ).length;

  // 12. 恐慌抛售次数（低位卖出 - 遇到利空立即卖出且后续反弹）
  const panicSellEvents = decisions.filter(d => 
    d.newsImpact < 0 && d.action === 'SELL' && (d.pnlPercent || 0) > 0.03
  ).length;

  return {
    logicMatchRate: impactNews.length > 0 ? correctLogic / impactNews.length : 0.5,
    noiseFilterRate: noiseFilterRate,
    avgHesitation: decisions.reduce((acc, d) => acc + d.hesitationMs, 0) / decisions.length,
    lossAversionCount: lossAversionEvents,
    manualTradeCount: manualDecisions.length,
    profitTakingCount: profitTakingEvents,
    maxSingleLoss: maxLoss,
    winRate: winRate,
    avgProfitWhenWin: avgProfit,
    avgLossWhenLose: avgLoss,
    newsReactionSpeed: newsReactionTime,
    fomoCount: fomoEvents,
    panicSellCount: panicSellEvents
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

  // ═══════════════════════════════════════════════════════════
  // 性格画像生成逻辑 - 基于多维度数据组合判断
  // 目标：减少重复性，增加个性化
  // ═══════════════════════════════════════════════════════════

  const logicRate = features.logicMatchRate;
  const noiseRate = features.noiseFilterRate;
  const lossCount = features.lossAversionCount;
  const manualCount = features.manualTradeCount;
  const avgHesitation = features.avgHesitation;

  // 1. 重度损失厌恶 + 高逻辑一致性 = "死守阵地的倔强派"
  if (lossCount >= 2 && logicRate > 0.6) {
    label = "死守阵地的倔强派";
    primaryBias = "损失厌恶 + 认知失调 (Loss Aversion + Cognitive Dissonance)";
    riskAppetite = 'Conservative';
  }
  // 2. 重度损失厌恶 + 低逻辑一致性 = "越陷越深的赌徒"
  else if (lossCount >= 2 && logicRate < 0.5) {
    label = "越陷越深的赌徒";
    primaryBias = "损失厌恶 + 沉没成本谬误 (Loss Aversion + Sunk Cost Fallacy)";
    riskAppetite = 'Aggressive';
  }
  // 3. 中度损失厌恶 + 决策慢 = "优柔寡断的守望者"
  else if (lossCount === 1 && avgHesitation > 6000) {
    label = "优柔寡断的守望者";
    primaryBias = "损失厌恶 + 决策瘫痪 (Loss Aversion + Decision Paralysis)";
    riskAppetite = 'Conservative';
  }
  // 4. 轻度损失厌恶 = "不甘心的固执派"
  else if (lossCount === 1) {
    label = "不甘心的固执派";
    primaryBias = "轻度损失厌恶 (Mild Loss Aversion)";
    riskAppetite = 'Conservative';
  }
  
  // 5. 高频手动交易 + 高逻辑一致性 = "自信满满的操盘手"
  else if (manualCount > 6 && logicRate > 0.7) {
    label = "自信满满的操盘手";
    primaryBias = "精准自信 (Calibrated Confidence)";
    riskAppetite = 'Aggressive';
  }
  // 6. 高频手动交易 + 低逻辑一致性 = "手痒难耐的冲动派"
  else if (manualCount > 6 && logicRate < 0.5) {
    label = "手痒难耐的冲动派";
    primaryBias = "过度自信 + 行动偏差 (Overconfidence + Action Bias)";
    riskAppetite = 'Aggressive';
  }
  // 7. 中频手动交易 = "坐不住的实干家"
  else if (manualCount > 3) {
    label = "坐不住的实干家";
    primaryBias = "行动偏好 (Action Bias)";
    riskAppetite = 'Aggressive';
  }

  // 8. 理性狙击手（高逻辑 + 低手动 + 高抗噪）
  else if (logicRate > 0.8 && manualCount <= 3 && noiseRate > 0.7) {
    label = "冷血理性的狙击手";
    primaryBias = "极致理性 (Hyper-Rationality)";
    riskAppetite = 'Rational';
  }
  // 9. 高逻辑 + 低抗噪 = "聪明但心软的分析师"
  else if (logicRate > 0.75 && noiseRate < 0.5) {
    label = "聪明但心软的分析师";
    primaryBias = "逻辑能力强但情绪易受影响 (Logical yet Emotional)";
    riskAppetite = 'Rational';
  }
  // 10. 中高逻辑 + 低手动 = "耐心的潜伏者"
  else if (logicRate > 0.65 && manualCount <= 2) {
    label = "耐心的潜伏者";
    primaryBias = "理性耐心 (Rational Patience)";
    riskAppetite = 'Rational';
  }

  // 11. 低抗噪 + 高频交易 = "被市场牵着走的跟风者"
  else if (noiseRate < 0.3 && manualCount > 3) {
    label = "被市场牵着走的跟风者";
    primaryBias = "羊群效应 + 噪音交易 (Herd Behavior + Noise Trading)";
    riskAppetite = 'Aggressive';
  }
  // 12. 低抗噪 + 低频交易 = "容易被吓到的谨慎派"
  else if (noiseRate < 0.4 && manualCount <= 3) {
    label = "容易被吓到的谨慎派";
    primaryBias = "确认偏差 + 风险厌恶 (Confirmation Bias + Risk Aversion)";
    riskAppetite = 'Conservative';
  }
  // 13. 中等抗噪 = "半信半疑的观察者"
  else if (noiseRate < 0.6 && noiseRate >= 0.4) {
    label = "半信半疑的观察者";
    primaryBias = "选择性注意 (Selective Attention)";
    riskAppetite = 'Conservative';
  }
  
  // 14. 决策极慢 = "完美主义的分析师"
  else if (avgHesitation > 10000) {
    label = "完美主义的分析师";
    primaryBias = "分析瘫痪 (Analysis Paralysis)";
    riskAppetite = 'Conservative';
  }
  // 15. 决策较慢 + 高逻辑 = "谨慎的决策者"
  else if (avgHesitation > 7000 && logicRate > 0.6) {
    label = "谨慎的决策者";
    primaryBias = "审慎决策 (Deliberative Decision Making)";
    riskAppetite = 'Conservative';
  }
  // 16. 决策快 + 低逻辑 = "凭直觉的冒险家"
  else if (avgHesitation < 3000 && logicRate < 0.5) {
    label = "凭直觉的冒险家";
    primaryBias = "直觉依赖 (Intuition Reliance)";
    riskAppetite = 'Aggressive';
  }
  // 17. 决策快 + 高逻辑 = "反应敏捷的老手"
  else if (avgHesitation < 4000 && logicRate > 0.7) {
    label = "反应敏捷的老手";
    primaryBias = "专家直觉 (Expert Intuition)";
    riskAppetite = 'Rational';
  }

  return { label, primaryBias, riskAppetite };
}