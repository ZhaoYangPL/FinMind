import { useState, useEffect, useRef, useMemo } from 'react';
import { GameEvent, NewsDetail } from '../components/BreakingNewsModal';
import newsLibrary from '../level_config.json';

const START_TIMESTAMP = 1175472000; 
const DAY_SECONDS = 86400;
const BASE_TICK_MS = 2000;
const BASE_NEWS_MIN_SEC = 7;
const BASE_NEWS_MAX_SEC = 9;

export type Candle = { time: number; open: number; high: number; low: number; close: number; };

function getNextNewsDelayMs() {
  const delaySec = Math.floor(Math.random() * (BASE_NEWS_MAX_SEC - BASE_NEWS_MIN_SEC + 1)) + BASE_NEWS_MIN_SEC;
  return delaySec * 1000;
}

export default function useGameEngine(speedMultiplier = 1) {
  const [mounted, setMounted] = useState(false);
  const [gameTime, setGameTime] = useState(10);
  // 💡 默认为暂停状态，等待 Onboarding 检查完成后再启动
  const [isPaused, setIsPaused] = useState(true);
  const [candles, setCandles] = useState<Candle[]>([]);
  
  const [nextNewsInMs, setNextNewsInMs] = useState(getNextNewsDelayMs()); 
  const [marketMomentum, setMarketMomentum] = useState(0);
  const [visibleNews, setVisibleNews] = useState<NewsDetail[]>([]);
  const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);
  
  // 记录弹窗打开的时间，用于计算犹豫时长
  const modalStartTime = useRef<number>(0);

  // 初始化
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setMounted(true); 
      
      let p = 100;
      const initialArr = Array.from({ length: 60 }, (_, i) => {
        const open = p;
        const close = +(p + (Math.random() - 0.5) * 0.5).toFixed(2);
        p = close;
        return {
          time: START_TIMESTAMP + (i * DAY_SECONDS),
          open, high: Math.max(open, close) + 0.1, low: Math.min(open, close) - 0.1, close
        };
      });
      setCandles(initialArr);
    });
    
    return () => cancelAnimationFrame(frameId);
  }, []);

  // 游戏循环
  useEffect(() => {
    if (!mounted || isPaused) return;

    const intervalMs = BASE_TICK_MS / Math.max(0.5, speedMultiplier);
    const ticker = setInterval(() => {
      setGameTime(prev => prev + (intervalMs / 1000));

      setNextNewsInMs(prevMs => {
        if (prevMs <= intervalMs) {
          // 安全访问 newsLibrary
          const library = (newsLibrary as NewsDetail[] | undefined) || [];
          if (library.length === 0) return getNextNewsDelayMs();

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
          
          return getNextNewsDelayMs();
        }
        return prevMs - intervalMs;
      });

      setCandles(prev => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        
        const basePrice = last.close;
        const noise = (Math.random() - 0.5) * 0.012; 
        let changePercent = marketMomentum + noise;
        changePercent = Math.max(-0.03, Math.min(0.03, changePercent)); 
        const nextClose = +(basePrice * (1 + changePercent)).toFixed(2);
        setMarketMomentum(m => m * 0.65); 
        
        return [...prev.slice(-200), {
          time: last.time + DAY_SECONDS, open: basePrice,
          high: +(Math.max(basePrice, nextClose) + Math.random() * 0.4).toFixed(2),
          low: +(Math.min(basePrice, nextClose) - Math.random() * 0.4).toFixed(2),
          close: nextClose
        }];
      });
  }, intervalMs);

    return () => clearInterval(ticker);
  }, [mounted, isPaused, marketMomentum, nextNewsInMs, gameTime, speedMultiplier]);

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
    marketMomentum
  };
}
