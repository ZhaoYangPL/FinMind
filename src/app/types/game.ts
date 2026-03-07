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
  manualTradeCount: number;  // 💡 添加缺失的字段
  totalReturnRate?: number;  // 💡 添加可选字段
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
