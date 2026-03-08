import { useState, useEffect, useRef, useMemo } from 'react';
import { GameEvent, NewsDetail } from '../components/BreakingNewsModal';
import { INTEL_MAX_COST, INTEL_MIN_COST, PaidIntel } from '../types/game';
import newsLibrary from '../level_config.json';
import paidIntelLibrary from '../../../data/Paid_news.json';

const START_TIMESTAMP = 1175472000; 
const DAY_SECONDS = 86400;

export type Candle = { 
  time: number; 
  open: number; 
  high: number; 
  low: number; 
  close: number; 
  volume: number;  // 成交量
};

const BASE_TICK_MS = 1500;
const NEWS_MIN_MS = 6000;
const NEWS_MAX_MS = 10000;

export default function useGameEngine(speedMultiplier: number = 1) {
  const [mounted, setMounted] = useState(false);
  const [gameTime, setGameTime] = useState(10);
  // 💡 默认为暂停状态，等待 Onboarding 检查完成后再启动
  const [isPaused, setIsPaused] = useState(true);
  const [candles, setCandles] = useState<Candle[]>([]);
  
  const [nextNewsInMs, setNextNewsInMs] = useState(() => {
    return Math.floor(Math.random() * (NEWS_MAX_MS - NEWS_MIN_MS + 1)) + NEWS_MIN_MS;
  }); 
  const [marketMomentum, setMarketMomentum] = useState(0);
  const [visibleNews, setVisibleNews] = useState<NewsDetail[]>([]);
  const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);

  // 💎 付费情报系统
  const [purchasedIntels, setPurchasedIntels] = useState<PaidIntel[]>([]);
  const [activeIntel, setActiveIntel] = useState<PaidIntel | null>(null);
  
  // 记录弹窗打开的时间，用于计算犹豫时长
  const modalStartTime = useRef<number>(0);

  // 初始化
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setMounted(true); 
      
      let p = 100;
      const baseVolume = 1000000; // 基础成交量
      const initialArr = Array.from({ length: 60 }, (_, i) => {
        const open = p;
        const close = +(p + (Math.random() - 0.5) * 0.5).toFixed(2);
        p = close;
        // 模拟成交量：基础量 + 随机波动
        const volume = Math.floor(baseVolume * (0.5 + Math.random()));
        return {
          time: START_TIMESTAMP + (i * DAY_SECONDS),
          open, 
          high: Math.max(open, close) + 0.1, 
          low: Math.min(open, close) - 0.1, 
          close,
          volume
        };
      });
      setCandles(initialArr);
    });
    
    return () => cancelAnimationFrame(frameId);
  }, []);

  // 游戏循环
  useEffect(() => {
    if (!mounted || isPaused) return;

    const safeSpeed = Number.isFinite(speedMultiplier) && speedMultiplier > 0 ? speedMultiplier : 1;
    const intervalMs = Math.max(200, Math.floor(BASE_TICK_MS / safeSpeed));

    const ticker = setInterval(() => {
      setGameTime(prev => prev + BASE_TICK_MS / 1000);

      setNextNewsInMs(prevMs => {
        if (prevMs <= 0) {
          // 安全访问 newsLibrary
          const library = (newsLibrary as NewsDetail[] | undefined) || [];
          if (library.length === 0) return NEWS_MIN_MS;

          const selectedNews = library[Math.floor(Math.random() * library.length)];
          
          const newsWithUniqueKey = {
            ...selectedNews,
            displayKey: `${selectedNews.news_id}-${gameTime}-${Math.random()}`
          };

          const distributedImpact = (selectedNews.impact_score || -0.015) / 12;
          setMarketMomentum(m => m + distributedImpact);

          const isHighImpact = Math.abs(selectedNews.impact_score || 0) >= 0.08;

          if (isHighImpact) {
            setIsPaused(true);
            modalStartTime.current = Date.now();
            setActiveModalEvent({
              step: 0,
              time_stamp: "重大信号",
              trigger_time_sec: gameTime,
              news: [selectedNews]
            });
          }

          setVisibleNews(v => [newsWithUniqueKey, ...v.slice(0, 19)]);
          
          return Math.floor(Math.random() * (NEWS_MAX_MS - NEWS_MIN_MS + 1)) + NEWS_MIN_MS; 
        }
        return prevMs - BASE_TICK_MS;
      });

      setCandles(prev => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        
        const basePrice = last.close;
        const noise = (Math.random() - 0.5) * 0.012; 
        let changePercent = marketMomentum + noise;
        changePercent = Math.max(-0.03, Math.min(0.03, changePercent)); 
        const nextClose = +(basePrice * (1 + changePercent)).toFixed(2);
        
        // 成交量：波动越大成交量越大
        const baseVolume = 1000000;
        const volumeMultiplier = 1 + Math.abs(changePercent) * 20; // 波动越大成交量越大
        const volume = Math.floor(baseVolume * volumeMultiplier * (0.7 + Math.random() * 0.6));
        
        setMarketMomentum(m => m * 0.65); 
        
        return [...prev.slice(-200), {
          time: last.time + DAY_SECONDS, 
          open: basePrice,
          high: +(Math.max(basePrice, nextClose) + Math.random() * 0.4).toFixed(2),
          low: +(Math.min(basePrice, nextClose) - Math.random() * 0.4).toFixed(2),
          close: nextClose,
          volume
        }];
      });
    }, intervalMs);

    return () => clearInterval(ticker);
  }, [mounted, isPaused, marketMomentum, nextNewsInMs, gameTime, speedMultiplier]);

  const paidIntelPool = useMemo(() => {
    const paidLibrary = (paidIntelLibrary as PaidIntel[] | undefined) || [];
    if (paidLibrary.length > 0) {
      return paidLibrary.map((item) => ({
        news_id: item.news_id,
        headline: item.headline,
        event_type: item.event_type || 'PAID_INTEL',
        impact_score: item.impact_score ?? 0,
        ai_prompt: item.ai_prompt ?? '暂无提示',
        explanation: item.explanation ?? '暂无名词解释'
      })) as PaidIntel[];
    }

    const library = (newsLibrary as NewsDetail[] | undefined) || [];
    return library
      .filter((item) => item.headline?.includes('【情报】'))
      .map((item) => ({
        news_id: item.news_id,
        headline: item.headline,
        event_type: 'PAID_INTEL',
        impact_score: item.impact_score ?? 0,
        ai_prompt: item.ai_prompt ?? '暂无提示',
        explanation: item.ai_prompt ?? '暂无名词解释'
      })) as PaidIntel[];
  }, []);

  const handlePurchaseIntel = (currentCash: number) => {
    const remainingIntels = paidIntelPool.filter(
      (intel) => !purchasedIntels.some((p) => p.news_id === intel.news_id)
    );

    if (remainingIntels.length === 0) {
      return { success: false, cost: 0, noIntel: true };
    }

    const cost = Math.floor(Math.random() * (INTEL_MAX_COST - INTEL_MIN_COST + 1)) + INTEL_MIN_COST;
    if (currentCash < cost) {
      return { success: false, cost, noIntel: false };
    }

    const intel = remainingIntels[Math.floor(Math.random() * remainingIntels.length)];
    setPurchasedIntels((prev) => [...prev, intel]);
    setActiveIntel(intel);
    setIsPaused(true);
    return { success: true, cost, intel };
  };

  const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 100, [candles]);

  return {
    mounted,
    gameTime,
    isPaused,
    setIsPaused,
    candles,
    visibleNews,
    activeModalEvent,
    setActiveModalEvent,
    lastPrice,
    modalStartTime,
    marketMomentum,
    // 💎 情报系统
    purchasedIntels,
    activeIntel,
    setActiveIntel,
    handlePurchaseIntel,
    remainingIntelCount: Math.max(0, paidIntelPool.length - purchasedIntels.length)
  };
}
