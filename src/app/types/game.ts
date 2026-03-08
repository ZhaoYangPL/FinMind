export interface UserDecision {
  newsId: string;
  action: 'BUY' | 'SELL' | 'STAY';
  hesitationMs: number;
  currentPrice: number;
  pnlPercent: number;
  newsImpact: number;
  eventType: string;
  timestamp: number;
  percentage?: number;  // 交易百分比 (0.25 | 0.5 | 1.0)
  // Optional fields for processed decisions
  ticker?: string;
  pnl?: number;
  relatedNewsContent?: string;
}

export interface ExtractedFeatures {
  logicMatchRate: number;
  noiseFilterRate: number;
  avgHesitation: number;
  lossAversionCount: number;
  manualTradeCount: number;
  profitTakingCount: number;
  maxSingleLoss: number;
  winRate: number;
  avgProfitWhenWin: number;
  avgLossWhenLose: number;
  newsReactionSpeed: number;
  fomoCount: number;
  panicSellCount: number;
  totalReturnRate?: number;
}

export interface PersonalityProfile {
  label: string;
  primaryBias: string;
  riskAppetite: 'Aggressive' | 'Conservative' | 'Rational';
}

export interface GameScores {
  returnRate: string;
  decisiveness: string;
  avgHesitation: number;
}

export interface SignificantTrade {
  ticker: string;
  action: string;
  pnl: number;
  pnlRate: string;
  newsContext: string;
}

export interface GameReportData {
  features: ExtractedFeatures;
  profile: PersonalityProfile;
  rawDecisions: UserDecision[];
  scores: GameScores;
  aiReport: string;
  knowledgeList?: string[];
}

export interface GameSubmitPayload {
  sessionId: string;
  initialCash: number;
  finalCash: number;
  decisions: UserDecision[];
}

// 🏆 排行榜相关类型
export interface LeaderboardEntry {
  id: string;
  nickname: string;
  returnRate: number;  // 收益率（如 12.5 表示 +12.5%，-5.2 表示 -5.2%）
  gameTime: number;    // 游戏时长（秒）
  createdAt: string;   // 创建时间
}

export interface LeaderboardUploadPayload {
  nickname: string;
  returnRate: number;
  gameTime: number;
}

export interface LeaderboardResponse {
  success: boolean;
  data?: LeaderboardEntry[];
  error?: string;
  rank?: number;  // 上传后返回的排名
}

// 💎 付费情报系统相关类型
export interface PaidIntel {
  news_id: string;
  headline: string;
  event_type: string;
  impact_score: number;
  ai_prompt: string;
  explanation: string;
}

// 情报价格范围
export const INTEL_MIN_COST = 1000;
export const INTEL_MAX_COST = 5000;
