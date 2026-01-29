// src/app/api/game/store.ts
// 💡 将接口定义在这里，方便全局引用
export interface UserDecision {
  newsId: string;
  action: 'BUY' | 'SELL' | 'STAY';
  hesitationMs: number;
  currentPrice: number;
  pnlPercent: number;
  newsImpact: number;
  eventType: string;
  timestamp: number;
}

export interface GameSession {
  decisions: UserDecision[];
  startTime: number;
}

const globalForStore = global as unknown as { sessionStore: Record<string, GameSession> };
export const sessionStore = globalForStore.sessionStore || {};
if (process.env.NODE_ENV !== 'production') globalForStore.sessionStore = sessionStore;