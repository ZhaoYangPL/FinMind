import { useState, useEffect, useRef } from 'react';
import { UserDecision } from '../types/game';

interface RoboAdvisorProps {
  currentPrice: number;
  positionSize: number;
  entryPrice: number;
  pnlPercent: number;
  marketMomentum: number;
  lastDecision: UserDecision | null;
}

// 消息库：不同场景下的多条文案
const MESSAGES = {
  CRASH: [
    "Market is crashing! Why are you holding?",
    "Gravity is winning. Still confident?",
    "This dip looks like a cliff.",
    "市场正在跳水，你是在做慈善吗？"
  ],
  RALLY_FIGHT: [
    "Fighting the trend? Market is rallying.",
    "Don't stand in front of a freight train.",
    "The trend is your friend, remember?",
    "逆势而为，勇气可嘉但钱包堪忧。"
  ],
  BOTTOM_SELL: [
    "Did you just sell at the bottom?",
    "Buy high, sell low... classic.",
    "Panic selling? We've all been there.",
    "恭喜，你可能刚刚卖在了地板上。"
  ],
  FOMO_BUY: [
    "Chasing the high? That's risky.",
    "FOMO is kicking in, isn't it?",
    "Buying at the top... bold move.",
    "追涨杀跌，韭菜的标准姿势。"
  ],
  LOSS_AVERSION: [
    "You're down 10%. Still hoping for a rebound?",
    "Cut your losses. Hope is not a strategy.",
    "The market doesn't care about your entry price.",
    "死扛亏损单，这是典型的损失厌恶。"
  ],
  PROFIT_HOLD: [
    "Nice gains! Don't get too greedy.",
    "Nobody went broke taking a profit.",
    "Paper profits can vanish in seconds.",
    "见好就收也是一种智慧。"
  ],
  IDLE: [
    "Cat got your tongue? Make a move!",
    "Analysis paralysis?",
    "The market is moving, why aren't you?",
    "还在犹豫？机会稍纵即逝。"
  ]
};

export default function useRoboAdvisor({
  currentPrice,
  positionSize,
  entryPrice,
  pnlPercent,
  marketMomentum,
  lastDecision
}: RoboAdvisorProps) {
  void entryPrice;
  const [advisorMessage, setAdvisorMessage] = useState<string>('');
  const [advisorMood, setAdvisorMood] = useState<'neutral' | 'warning' | 'panic'>('neutral');
  
  // Track recent price history
  const priceHistory = useRef<number[]>([]);
  // Prevent spamming the same message type
  const lastMessageType = useRef<string>('');
  const lastMessageTime = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const getRandomMsg = (type: keyof typeof MESSAGES) => {
    const list = MESSAGES[type];
    return list[Math.floor(Math.random() * list.length)];
  };

  const lastDecisionRef = useRef(lastDecision);
  
  // Update refs when props change
  useEffect(() => {
    priceHistory.current = [...priceHistory.current.slice(-19), currentPrice];
    lastDecisionRef.current = lastDecision;
  }, [currentPrice, lastDecision]);

  useEffect(() => {
    const checkAdvisorLogic = () => {
        const now = Date.now();
        // Minimum interval between messages (4 seconds)
        if (now - lastMessageTime.current < 4000) return;

        let message = '';
        let mood: 'neutral' | 'warning' | 'panic' = 'neutral';
        let msgType = '';
        
        const decision = lastDecisionRef.current;

        // 1. Panic Sell Detection (Sell at local low)
        if (decision?.action === 'SELL' && now - decision.timestamp < 1000) {
          const recentLow = Math.min(...priceHistory.current);
          if (decision.currentPrice <= recentLow * 1.02) {
            msgType = 'BOTTOM_SELL';
            message = getRandomMsg('BOTTOM_SELL');
            mood = 'neutral';
          }
        }

        // 2. FOMO Buy Detection (Buy after sharp rise)
        if (!message && decision?.action === 'BUY' && now - decision.timestamp < 1000) {
           const recentHigh = Math.max(...priceHistory.current);
           // If buying near recent high and momentum is very high
           if (decision.currentPrice >= recentHigh * 0.98 && marketMomentum > 0.03) {
             msgType = 'FOMO_BUY';
             message = getRandomMsg('FOMO_BUY');
             mood = 'warning';
           }
        }

        // 3. Loss Aversion (Holding deep loss)
        if (!message && positionSize > 0 && pnlPercent < -0.10) {
          // Only warn occasionally
          if (Math.random() > 0.7) {
            msgType = 'LOSS_AVERSION';
            message = getRandomMsg('LOSS_AVERSION');
            mood = 'panic';
          }
        }

        // 4. Momentum/Crash Checks
        if (!message) {
          if (marketMomentum < -0.04 && positionSize > 0) {
            msgType = 'CRASH';
            message = getRandomMsg('CRASH');
            mood = 'panic';
          }
        }
        
        if (message && msgType !== lastMessageType.current) {
          // Clear any existing timer to avoid conflict
          if (timerRef.current) {
            clearTimeout(timerRef.current);
          }

          setAdvisorMessage(message);
          setAdvisorMood(mood);
          lastMessageType.current = msgType;
          lastMessageTime.current = now;
          
          timerRef.current = setTimeout(() => {
            setAdvisorMessage('');
            setAdvisorMood('neutral');
            timerRef.current = null;
          }, 3500);
        }
    };

    // Run logic check periodically instead of on every render
    const interval = setInterval(checkAdvisorLogic, 500);
    return () => clearInterval(interval);
  }, [marketMomentum, positionSize, pnlPercent]); // Re-create interval only when low-freq props change

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { advisorMessage, advisorMood };
}
