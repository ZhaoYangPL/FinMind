// src/app/api/game/log-action/route.ts
import { NextResponse } from 'next/server';
import { sessionStore } from '../store';
// 💡 1. 定义单次决策的结构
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

// 💡 2. 定义会话的结构
export interface GameSession {
  decisions: UserDecision[];
  startTime: number;
}

// 💡 3. 使用定义的接口取代 any
// const sessionStore: Record<string, GameSession> = {};

export async function POST(request: Request) {
  const body = await request.json();
  const { sessionId, newsId, action, hesitationMs, currentPrice, pnlPercent, newsImpact, eventType } = body;

  if (!sessionStore[sessionId]) {
    sessionStore[sessionId] = { decisions: [], startTime: Date.now() };
  }

  // 💡 TypeScript 现在知道 d 是什么类型了
  sessionStore[sessionId].decisions.push({
    newsId, action, hesitationMs, currentPrice, pnlPercent, newsImpact, eventType,
    timestamp: Date.now()
  });
  // 在 POST 函数末尾添加
    console.log(`--- Session: ${sessionId} 的最新决策流 ---`);
    console.table(sessionStore[sessionId].decisions.map(d => ({
    ID: d.newsId.slice(0, 8),
    Action: d.action,
    Impact: d.newsImpact,
    Wait: `${d.hesitationMs}ms`,
    PnL: `${(d.pnlPercent * 100).toFixed(1)}%`
    })));

  // 💡 调试：如果这里打印出的 index 还在增加，说明清理没成功
  console.log(`[Log-Action] ${sessionId} 已存入，当前总数: ${sessionStore[sessionId].decisions.length}`);

  return NextResponse.json({ status: 'success' });
}

export { sessionStore };