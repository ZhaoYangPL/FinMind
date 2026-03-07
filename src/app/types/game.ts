export interface UserDecision {
  newsId: string;
  action: 'BUY' | 'SELL' | 'STAY';
  tradePct?: number;
  hesitationMs: number;
  currentPrice: number;
  pnlPercent: number;
  newsImpact: number;
  eventType: string;
  timestamp: number;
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
