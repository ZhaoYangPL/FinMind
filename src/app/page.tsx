// "use client";
// import React, { useEffect, useMemo, useState } from "react";
// import dynamic from "next/dynamic";
// import TopDashboard from "./components/TopDashboard";
// import NewsFeed from "./components/NewsFeed";
// import TradeConsole from "./components/TradeConsole";
// import useTradingLogic from "./hooks/useTradingLogic";
// import { motion, AnimatePresence } from 'framer-motion';

// import levelConfig from "E:/Desktop/Hackathon/FinMind/level_config.json"; // 💡 导入同学 C 写的剧本

// // Chart 仅客户端运行
// const Chart = dynamic(() => import("./components/Chart"), { ssr: false });

// type Candle = {
//   time: string;
//   open: number;
//   high: number;
//   low: number;
//   close: number;
// };

// export default function Page() {
//   // 初始生成历史烛台
//   const [candles, setCandles] = useState<Candle[]>(() => {
//     const arr: Candle[] = [];
//     let price = 100;
//     for (let i = 0; i < 120; i++) {
//       const open = price;
//       const close = +(price + (Math.random() - 0.45) * 1.5).toFixed(2);
//       const high = Math.max(open, close) + Math.random() * 1;
//       const low = Math.min(open, close) - Math.random() * 1;
//       arr.push({
//         time: `${i}`,
//         open,
//         high: +high.toFixed(2),
//         low: +low.toFixed(2),
//         close,
//       });
//       price = close;
//     }
//     return arr;
//   });

//   const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 0, [
//     candles,
//   ]);

//   const trading = useTradingLogic(100000);

//   useEffect(() => {
//     if (lastPrice) trading.updatePrice(lastPrice);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [lastPrice]);

//   // 每秒生成新烛台（演示流式）
//   useEffect(() => {
//     const id = setInterval(() => {
//       setCandles((prev) => {
//         const last = prev[prev.length - 1];
//         const open = last.close;
//         const close = +(open + (Math.random() - 0.5) * 2).toFixed(2);
//         const high = Math.max(open, close) + Math.random();
//         const low = Math.min(open, close) - Math.random();
//         const next = {
//           time: String(Number(last.time) + 1),
//           open,
//           high: +high.toFixed(2),
//           low: +low.toFixed(2),
//           close,
//         };
//         return [...prev.slice(-300), next];
//       });
//     }, 1000);
//     return () => clearInterval(id);
//   }, []);

//   return (
//     <main className="min-h-screen p-6">
//       {/* 顶部仪表盘 */}
//       <TopDashboard
//         totalPL={trading.plPercent}
//         entryPrice={trading.entryPrice}
//         currentPrice={trading.currentPrice}
//         cash={trading.cash}
//       />

//       {/* 主体 12 栅格：左 8 / 右 4 */}
//       <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-4 mt-6">
//         <div
//           className="col-span-8 border border-[#1f1f1f] rounded-md overflow-hidden"
//           style={{ height: 700 }}
//         >
//           <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f]">
//             <span className="font-medium">历史盯盘 · 时空压缩</span>
//             <div className="ml-auto text-sm text-gray-400">
//               实时价 {lastPrice.toFixed(2)}
//             </div>
//           </div>
//           <div className="h-[calc(100%-40px)]">
//             <Chart data={candles} />
//           </div>
//         </div>

//         <div className="col-span-4 flex flex-col gap-4">
//           <div className="flex-1 border border-[#1f1f1f] rounded-md overflow-hidden">
//             <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f]">
//               <span className="font-medium">脱敏新闻流</span>
//             </div>
//             <div className="p-3 h-[420px] overflow-auto">
//               <NewsFeed />
//             </div>
//           </div>

//           <TradeConsole
//             cash={trading.cash}
//             positionSize={trading.positionSize}
//             entryPrice={trading.entryPrice}
//             currentPrice={trading.currentPrice}
//             plPercent={trading.plPercent}
//             onBuy={trading.buyAll}
//             onSell={trading.sellAll}
//           />
//         </div>
//       </div>
//     </main>
//   );
// }

// "use client";

// import React, { useEffect, useMemo, useState } from "react";
// import dynamic from "next/dynamic";
// import TopDashboard from "./components/TopDashboard";
// import NewsFeed from "./components/NewsFeed";
// import TradeConsole from "./components/TradeConsole";
// import useTradingLogic from "./hooks/useTradingLogic";
// import levelConfig from "./level_config.json"; // 💡 导入剧本
// import BreakingNewsModal from "./components/BreakingNewsModal";

// // 💡 建议在组件外部定义接口，方便多处复用
// interface GameEvent {
//   step: number;
//   time_stamp: string;
//   trigger_time_sec: number;
//   news: {
//     news_id: string;
//     headline: string;
//     ai_prompt: string;
//     event_type: string;
//   }[];
// }

// // 💡 定义一个起始时间（2007年4月2日，对应剧本 Step 1）
// const START_TIMESTAMP = Math.floor(new Date('2007-04-02').getTime() / 1000);
// const DAY_SECONDS = 86400;

// // 禁用 Chart 的 SSR，防止其在服务端尝试调用浏览器 API
// const Chart = dynamic(() => import("./components/Chart"), { 
//   ssr: false,
//   loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" /> 
// });

// // 💡 修正类型定义：time 必须是数字（时间戳）
// type Candle = { 
//   time: number; 
//   open: number; 
//   high: number; 
//   low: number; 
//   close: number; 
// };

// export default function Page() {
//   // --- 1. 状态管理 ---
//   const [mounted, setMounted] = useState(false); // 💡 水合防御闸门
//   const [gameTime, setGameTime] = useState(0); // 💡 游戏时钟 (秒)
//   const [isPaused, setIsPaused] = useState(false); // 💡 AI 质询时的暂停开关
//   const [candles, setCandles] = useState<Candle[]>([]);
  
//   // 💡 修复：声明控制弹窗的状态和 Setter
//   const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);
//   // 获取同学 C 的 2008 关卡配置
//   const config = levelConfig.level_config_1;
//   // const trading = useTradingLogic(100000);
  
//   // --- 2. 核心逻辑：新闻过滤与 AI 质询 ---
//   // 根据当前游戏时间，动态筛选出应该展示的新闻
//   const currentNews = useMemo(() => {
//     if (!mounted) return [];
//     return config.events
//       .filter(event => event.trigger_time_sec <= gameTime)
//       .flatMap(event => event.news);
//   }, [gameTime, config.events, mounted]);

//   // --- 3. 生命周期：挂载与初始化 ---
// // 在 Page 组件内部
// useEffect(() => {
//   // 1. 标记进入浏览器环境
//   setMounted(true);

//   // 2. 将数据生成逻辑封装
//   const generateInitialData = () => {
//     const initialArr: Candle[] = [];
//     let price = 100;
//     for (let i = 0; i < 120; i++) {
//       const open = price;
//       const close = +(price + (Math.random() - 0.45) * 1.5).toFixed(2);
//       initialArr.push({
//         time: START_TIMESTAMP + (i * DAY_SECONDS),
//         open,
//         high: +(Math.max(open, close) + Math.random()).toFixed(2),
//         low: +(Math.min(open, close) - Math.random()).toFixed(2),
//         close,
//       });
//       price = close;
//     }
//     setCandles(initialArr);
//   };

//   generateInitialData();
//   // eslint-disable-next-line react-hooks/exhaustive-deps
// }, []); // 仅在挂载时执行一次

//   // --- 4. 游戏主循环 (Ticker) ---
//   const trading = useTradingLogic(100000);
//   const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 0, [candles]);

//   useEffect(() => {
//     if (!mounted || isPaused || candles.length === 0) return;

//     const ticker = setInterval(() => {
//       // 更新游戏时钟
//       setGameTime(prev => {
//         if (prev >= config.total_duration_sec) {
//           clearInterval(ticker);
//           return prev;
//         }
//         return prev + 1;
//       });

//       // 模拟 K 线流
//       setCandles(prev => {
//         const last = prev[prev.length - 1];
//         const open = last.close;
//         const close = +(open + (Math.random() - 0.5) * 2).toFixed(2);
//         return [...prev.slice(-299), {
//           time: last.time + DAY_SECONDS,
//           open,
//           high: +(Math.max(open, close) + Math.random()).toFixed(2),
//           low: +(Math.min(open, close) - Math.random()).toFixed(2),
//           close
//         }];
//       });
//     }, 1000);

//     return () => clearInterval(ticker);
//   }, [mounted, isPaused, config.total_duration_sec, candles.length]);

//   // 同步价格到交易逻辑
//   useEffect(() => {
//     if (lastPrice) trading.updatePrice(lastPrice);
//   }, [lastPrice, trading]);

// // --- 4. 监听重大事件触发弹窗 ---
//   useEffect(() => {
//     const triggerEvent = config.events.find(e => e.trigger_time_sec === gameTime);
//     if (triggerEvent) {
//       // 💡 只有重大类型（如 Step 的第一条新闻）才触发弹窗
//       setIsPaused(true); 
//       setActiveModalEvent(triggerEvent as GameEvent);
//     }
//   }, [gameTime, config.events]);

//   // --- 5. 弹窗决策处理 ---
//   const handleDecision = (action: 'BUY' | 'SELL' | 'STAY') => {
//     if (action === 'BUY') trading.buyAll();
//     if (action === 'SELL') trading.sellAll();
    
//     // 💡 决策完毕，关闭弹窗并继续游戏
//     setActiveModalEvent(null);
//     setIsPaused(false);
//   };

//   useEffect(() => {
//     if (lastPrice) trading.updatePrice(lastPrice);
//   }, [lastPrice, trading]);

//   // 💡 水合防御：如果没挂载成功，返回空黑屏，避免 SSR 冲突
//   if (!mounted) return <div className="min-h-screen bg-black" />;

//   return (
//     <main className="min-h-screen p-6 bg-[#0a0a0a] text-gray-100 font-mono">
//       <BreakingNewsModal 
//         isOpen={!!activeModalEvent} 
//         eventData={activeModalEvent} 
//         onDecision={handleDecision}
//       />

//       {/* 进度条：显示时空压缩进度 (10分钟跑完剧本) */}
//       <div className="w-full bg-[#1f1f1f] h-1 mt-4">
//         <div 
//           className="bg-blue-600 h-full transition-all duration-1000" 
//           style={{ width: `${(gameTime / config.total_duration_sec) * 100}%` }}
//         />
//       </div>

//       <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-4 mt-6">
//         <div className="col-span-8 border border-[#1f1f1f] rounded-sm bg-[#0d0d0d] h-[700px] overflow-hidden">
//           <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
//             <span className="text-xs font-bold text-gray-400">历史盯盘 // 2008 CRISIS</span>
//             <div className="ml-auto text-[10px] text-blue-500">T + {gameTime}S</div>
//           </div>
//           <div className="h-[calc(100%-40px)]">
//             <Chart data={candles} />
//           </div>
//         </div>

//         <div className="col-span-4 flex flex-col gap-4">
//           <div className="flex-1 border border-[#1f1f1f] rounded-sm bg-[#0d0d0d] overflow-hidden flex flex-col">
//             <div className="px-4 py-2 border-b border-[#1f1f1f] bg-[#141414] text-xs font-bold text-red-500 animate-pulse">
//               LIVE FEED // 脱敏新闻流
//             </div>
//             <div className="flex-1 p-3 overflow-y-auto">
//               <NewsFeed news={currentNews} /> 
//             </div>
//           </div>

//           <TradeConsole
//             cash={trading.cash}
//             positionSize={trading.positionSize}
//             entryPrice={trading.entryPrice}
//             currentPrice={trading.currentPrice}
//             plPercent={trading.plPercent}
//             onBuy={trading.buyAll}
//             onSell={trading.sellAll}
//           />
//         </div>
//       </div>
//     </main>
//   );
// }

// "use client";

// import React, { useEffect, useMemo, useState, useRef } from "react";
// import dynamic from "next/dynamic";
// import TopDashboard from "./components/TopDashboard";
// import NewsFeed from "./components/NewsFeed";
// import TradeConsole from "./components/TradeConsole";
// import useTradingLogic from "./hooks/useTradingLogic";
// import levelConfig from "./level_config.json"; 
// import BreakingNewsModal, { GameEvent, NewsDetail } from "./components/BreakingNewsModal";
// // 💡 1. 导入同学 A 准备的历史数据
// import historicalPrices from "./historical_data.json";

// const START_TIMESTAMP = Math.floor(new Date('2007-04-02').getTime() / 1000);
// const DAY_SECONDS = 86400;
// const TRICKLE_SPEED_MS = 3000;
// const INITIAL_CANDLES_COUNT = 120; // 初始展示 120 根 K 线

// const Chart = dynamic(() => import("./components/Chart"), { 
//   ssr: false,
//   loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" /> 
// });

// type Candle = { 
//   time: number; 
//   open: number; 
//   high: number; 
//   low: number; 
//   close: number; 
// };

// export default function Page() {
//   const [mounted, setMounted] = useState(false);
//   const [gameTime, setGameTime] = useState(0);
//   const [isPaused, setIsPaused] = useState(false);
//   const [candles, setCandles] = useState<Candle[]>([]);
  
//   const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);
//   const [newsQueue, setNewsQueue] = useState<NewsDetail[]>([]); 
//   const [visibleNews, setVisibleNews] = useState<NewsDetail[]>([]); 
//   const processedTimes = useRef<Set<number>>(new Set()); // 💡 用于防止重复触发
//   const processedNewsIds = useRef<Set<string>>(new Set()); // 💡 物理去重：记录已显示的 ID
//   const config = levelConfig.level_config_1;
//   const trading = useTradingLogic(100000);
//   const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 0, [candles]);

//   // --- 💡 强力去重函数 ---
//   const pushToVisible = (item: NewsDetail) => {
//     if (processedNewsIds.current.has(item.news_id)) return; // 如果 ID 已存在，直接拦截
    
//     processedNewsIds.current.add(item.news_id);
//     setVisibleNews(prev => [item, ...prev]); // 最新消息置顶
//   };

//   // --- 💡 2. 决策上报接口（对接同学 A） ---
//   const logTradeToBackend = async (action: 'BUY' | 'SELL' | 'STAY', price: number) => {
//     try {
//       console.log(`[Trade Log] Time: ${gameTime}s, Action: ${action}, Price: ${price}`);
//       // 💡 发送给后端同学 A 的接口
//       await fetch('/api/log-trade', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           game_time_sec: gameTime,
//           action: action,
//           execution_price: price,
//           cash_remaining: trading.cash,
//           position_size: trading.positionSize,
//           timestamp: Date.now()
//         })
//       });
//     } catch (e) {
//       console.warn("后端接口尚未就绪，仅执行前端逻辑");
//     }
//   };

//   // --- 1. 修复 setMounted 错误 ---
//   // 使用 requestAnimationFrame 将状态更新推迟到下一帧，避开同步渲染冲突
// // --- 3. 初始化：载入真实历史的前 120 根数据 ---
//   useEffect(() => {
//     const frameId = requestAnimationFrame(() => {
//       setMounted(true);
//       // 💡 替换：直接从 JSON 中切片
//       setCandles(historicalPrices.slice(0, INITIAL_CANDLES_COUNT));
//     });
//     return () => cancelAnimationFrame(frameId);
//   }, []);

// // --- 2. 修正主循环 (逻辑移入回调，增加防重检查) ---
//   useEffect(() => {
//     if (!mounted || isPaused || candles.length === 0) return;

// const ticker = setInterval(() => {
//       // 1. 💡 修复作用域：在 setInterval 顶部计算 nextTime，确保后续逻辑都能访问到它
//       const nextTime = gameTime + 1;

//       // 2. 检查该时间点是否有预设新闻事件
//       if (!processedTimes.current.has(nextTime)) {
//         const triggerEvent = config.events.find(e => e.trigger_time_sec === nextTime);
//         if (triggerEvent) {
//           processedTimes.current.add(nextTime); // 标记已处理
          
//           const impactNews = triggerEvent.news[0];
//           if (impactNews) {
//             setIsPaused(true); // 冲击新闻触发，立即暂停游戏
//             setActiveModalEvent(triggerEvent as unknown as GameEvent);
//             pushToVisible(impactNews); // 物理去重并展示置顶
//           }

//           if (triggerEvent.news.length > 1) {
//             setNewsQueue(prev => [...prev, ...triggerEvent.news.slice(1)]);
//           }
//         }
//       }

//       // 3. 💡 同步更新游戏时间
//       setGameTime(nextTime);
// // 💡 替换：从历史 JSON 数组中按索引取下一根 K 线
//       const nextDataIndex = INITIAL_CANDLES_COUNT + nextTime;
//       if (nextDataIndex < historicalPrices.length) {
//         const nextCandle = historicalPrices[nextDataIndex];
//         setCandles(prev => [...prev.slice(-299), nextCandle]);
//       } else {
//         clearInterval(ticker);
//         console.log("历史数据回放结束");
//       }
//     }, 1000);

//     return () => clearInterval(ticker);
//   }, [mounted, isPaused, candles.length, config.events, gameTime]);

//   // --- 3. 滴灌循环逻辑 (保持不变，因为 setInterval 回调是安全的) ---
//   useEffect(() => {
//     if (isPaused || newsQueue.length === 0) return;

//     const trickleId = setInterval(() => {
//       setNewsQueue(([nextNews, ...remainingQueue]) => {
//         if (nextNews) {
//           // setVisibleNews(prev => [nextNews, ...prev]);
//           pushToVisible(nextNews); // 💡 调用强力去重
//         }
//         return remainingQueue;
//       });
//     }, TRICKLE_SPEED_MS); 

//     return () => clearInterval(trickleId);
//   }, [isPaused, newsQueue]);

//   const handleDecision = async(action: 'BUY' | 'SELL' | 'STAY') => {
//     if (action === 'BUY') trading.buyAll();
//     if (action === 'SELL') trading.sellAll();
//     // setActiveModalEvent(null);
//     // setIsPaused(false); 
//     // 💡 同步给同学 A
//     await logTradeToBackend(action, lastPrice);

//     setActiveModalEvent(null);
//     setIsPaused(false);
//   };

//   useEffect(() => {
//     if (lastPrice) trading.updatePrice(lastPrice);
//   }, [lastPrice, trading]);

//   if (!mounted) return <div className="min-h-screen bg-black" />;

//   return (
//     <main className="min-h-screen p-6 bg-[#0a0a0a] text-gray-100 font-mono">
//       <BreakingNewsModal 
//         isOpen={!!activeModalEvent} 
//         eventData={activeModalEvent} 
//         onDecision={handleDecision}
//       />

//       <div className="w-full bg-[#1f1f1f] h-1 mt-4">
//         <div 
//           className="bg-blue-600 h-full transition-all duration-1000" 
//           style={{ width: `${(gameTime / config.total_duration_sec) * 100}%` }}
//         />
//       </div>

//       <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-4 mt-6">
//         <div className="col-span-8 border border-[#1f1f1f] rounded-sm bg-[#0d0d0d] h-[700px] overflow-hidden">
//           <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
//             <span className="text-xs font-bold text-gray-400">历史盯盘 // 2008 CRISIS</span>
//             <div className="ml-auto text-[10px] text-blue-500">T + {gameTime}S</div>
//           </div>
//           <div className="h-[calc(100%-40px)]">
//             <Chart data={candles} />
//             <div className="absolute top-4 left-4 pointer-events-none opacity-20">
//                <p className="text-[40px] font-black italic">HISTORICAL DATA</p>
//                <p className="text-xs">SOURCE: S&P 500 RECONSTRUCTION (2007-2009)</p>
//              </div>
//           </div>
//         </div>

//         <div className="col-span-4 flex flex-col gap-4">
//           <div className="flex-1 border border-[#1f1f1f] rounded-sm bg-[#0d0d0d] overflow-hidden flex flex-col">
//             <div className="px-4 py-2 border-b border-[#1f1f1f] bg-[#141414] text-xs font-bold text-red-500 flex justify-between items-center">
//               <span className="animate-pulse">LIVE FEED // 脱敏新闻流</span>
//               {newsQueue.length > 0 && (
//                 <span className="text-[10px] text-gray-500 font-normal">
//                   队列中: {newsQueue.length}
//                 </span>
//               )}
//             </div>
//             <div className="flex-1 p-3 overflow-hidden">
//               <NewsFeed news={visibleNews} /> 
//             </div>
//           </div>

//           <TradeConsole
//             cash={trading.cash}
//             positionSize={trading.positionSize}
//             entryPrice={trading.entryPrice}
//             currentPrice={trading.currentPrice}
//             plPercent={trading.plPercent}
//             onBuy={trading.buyAll}
//             onSell={trading.sellAll}
//           />
//         </div>
//       </div>

//       <TopDashboard
//         totalPL={trading.plPercent}
//         entryPrice={trading.entryPrice}
//         currentPrice={lastPrice}
//         cash={trading.cash}
//       />
//     </main>
//   );
// }

// "use client";

// import React, { useEffect, useMemo, useState, useRef } from "react";
// import dynamic from "next/dynamic";
// import TopDashboard from "./components/TopDashboard";
// import NewsFeed from "./components/NewsFeed";
// import TradeConsole from "./components/TradeConsole";
// import useTradingLogic from "./hooks/useTradingLogic";
// import levelConfig from "./level_config.json"; 
// import BreakingNewsModal, { GameEvent, NewsDetail } from "./components/BreakingNewsModal";

// const START_TIMESTAMP = 1175472000; // 2007年起始
// const DAY_SECONDS = 86400;

// const Chart = dynamic(() => import("./components/Chart"), { 
//   ssr: false,
//   loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" /> 
// });

// type Candle = { time: number; open: number; high: number; low: number; close: number; };

// export default function Page() {
//   const [mounted, setMounted] = useState(false);
//   const [gameTime, setGameTime] = useState(0);
//   const [isPaused, setIsPaused] = useState(false);
//   const [candles, setCandles] = useState<Candle[]>([]);
  
//   // 💡 核心状态：市场动量。正值代表上涨趋势，负值代表下跌压力。
//   const [marketMomentum, setMarketMomentum] = useState(0);
//   const [visibleNews, setVisibleNews] = useState<NewsDetail[]>([]);
//   const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);

//   const config = levelConfig.level_config_1;
//   const trading = useTradingLogic(100000);
//   const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 100, [candles]);

//   // 💡 1. 预备新闻池：将剧本中所有新闻打散，方便随机抽取
//   const newsPool = useMemo(() => {
//     return config.events.flatMap(e => e.news);
//   }, [config]);

//   // 💡 2. 根据新闻性质计算冲击力 (Sentiment Impact)
//   const calculateImpact = (news: NewsDetail) => {
//     const type = news.event_type;
//     // 目前库里全是利空，我们设定不同的下跌强度
//     switch (type) {
//       case "BANKRUPTCY": return -0.12; // 暴跌 12%
//       case "SYSTEMIC_SHOCK": return -0.08; // 大跌 8%
//       case "CREDIT_CRISIS": return -0.05; 
//       case "SECTOR_DISTRESS": return -0.03;
//       default: return -0.015;
//     }
//   };

//   // --- 初始化数据 ---
//   useEffect(() => {
//     setMounted(true);
//     let p = 100;
//     const initialArr = Array.from({ length: 60 }, (_, i) => {
//       const open = p;
//       const close = +(p + (Math.random() - 0.5) * 0.5).toFixed(2);
//       p = close;
//       return {
//         time: START_TIMESTAMP + (i * DAY_SECONDS),
//         open, high: Math.max(open, close) + 0.1, low: Math.min(open, close) - 0.1, close
//       };
//     });
//     setCandles(initialArr);
//   }, []);

//   // --- 💡 3. 核心驱动引擎：随机时间抽取新闻 + 实时调整价格 ---
//   useEffect(() => {
//     if (!mounted || isPaused) return;

//     const ticker = setInterval(() => {
//       setGameTime(prev => {
//         const nextTime = prev + 1;

//         // A. 随机触发新闻逻辑：每秒有 3% 的概率抽取出一条新闻
//         if (Math.random() < 0.03 && newsPool.length > 0) {
//           const randomIndex = Math.floor(Math.random() * newsPool.length);
//           const selectedNews = newsPool[randomIndex];

//           // 触发价格冲击：将负动量注入市场
//           const impact = calculateImpact(selectedNews);
//           setMarketMomentum(current => current + impact);

//           // 触发弹窗暂停游戏，强迫玩家决策
//           setIsPaused(true);
//           setActiveModalEvent({
//             step: 99, // 动态生成的 step
//             time_stamp: "突发时刻",
//             trigger_time_sec: nextTime,
//             news: [selectedNews]
//           });

//           // 加入侧边栏显示
//           setVisibleNews(v => [selectedNews, ...v.slice(0, 19)]);
//         }
//         return nextTime;
//       });

//       // B. 价格生成逻辑：基于当前动量产生下一根 K 线
//       setCandles(prev => {
//         const last = prev[prev.length - 1];
//         const basePrice = last.close;
        
//         // 随机小噪声
//         const noise = (Math.random() - 0.5) * 0.002;
        
//         // 核心公式：下一秒价格 = 当前价 * (1 + 市场动量 + 随机噪声)
//         // 这样如果 marketMomentum 为负，股价必跌
//         const changePercent = marketMomentum + noise;
//         const nextClose = +(basePrice * (1 + changePercent)).toFixed(2);
        
//         // 💡 动量衰减：每秒动量会自动向 0 恢复 15% (均值回归)
//         // 这模拟了市场在冲击后的逐渐平稳，防止价格无限跌破零
//         setMarketMomentum(m => m * 0.85);

//         return [...prev.slice(-200), {
//           time: last.time + DAY_SECONDS,
//           open: basePrice,
//           high: +(Math.max(basePrice, nextClose) + Math.random() * 0.2).toFixed(2),
//           low: +(Math.min(basePrice, nextClose) - Math.random() * 0.2).toFixed(2),
//           close: nextClose
//         }];
//       });
//     }, 1000);

//     return () => clearInterval(ticker);
//   }, [mounted, isPaused, marketMomentum, newsPool]);

//   // --- 处理弹窗决策 ---
//   const handleDecision = (action: 'BUY' | 'SELL' | 'STAY') => {
//     if (action === 'BUY') trading.buyAll();
//     if (action === 'SELL') trading.sellAll();
//     setActiveModalEvent(null);
//     setIsPaused(false); // 恢复运行，此时股价会因刚才注入的负动量开始大跌
//   };

//   useEffect(() => {
//     if (lastPrice) trading.updatePrice(lastPrice);
//   }, [lastPrice, trading]);

//   if (!mounted) return <div className="min-h-screen bg-black" />;

//   return (
//     <main className="min-h-screen p-6 bg-[#0a0a0a] text-gray-100 font-mono relative overflow-hidden">
//       <BreakingNewsModal isOpen={!!activeModalEvent} eventData={activeModalEvent} onDecision={handleDecision} />
//       <TopDashboard totalPL={trading.plPercent} entryPrice={trading.entryPrice} currentPrice={lastPrice} cash={trading.cash} />

//       <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-4 mt-6">
//         <div className="col-span-8 border border-[#1f1f1f] bg-[#0d0d0d] h-[700px] overflow-hidden">
//           <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
//             <span className="text-xs font-bold text-gray-400">实时模拟引擎 // EVOLUTION MODE</span>
//             <div className="ml-auto text-[10px] text-blue-500 font-bold">GAME TIME: {gameTime}S</div>
//           </div>
//           <div className="h-[calc(100%-40px)] relative">
//             <Chart data={candles} />
//             <div className="absolute top-4 left-4 pointer-events-none opacity-20">
//               <p className="text-[32px] font-black italic">SENTIMENT DRIVEN</p>
//               <p className="text-[10px]">DYNAMIC PRICE ACTION // NEWS CAUSALITY ENABLED</p>
//             </div>
//           </div>
//         </div>

//         <div className="col-span-4 flex flex-col gap-4">
//           <div className="flex-1 border border-[#1f1f1f] bg-[#0d0d0d] overflow-hidden flex flex-col">
//             <div className="px-4 py-2 border-b border-[#1f1f1f] bg-[#141414] text-xs font-bold text-red-500 flex justify-between uppercase">
//               <span className="animate-pulse">LIVE FEED</span>
//               <span className="text-gray-600 font-normal">SENTIMENT: {marketMomentum < 0 ? 'BEARISH' : 'NEUTRAL'}</span>
//             </div>
//             <div className="flex-1 p-3 overflow-hidden">
//               <NewsFeed news={visibleNews} /> 
//             </div>
//           </div>
//           <TradeConsole cash={trading.cash} positionSize={trading.positionSize} entryPrice={trading.entryPrice} currentPrice={lastPrice} plPercent={trading.plPercent} onBuy={trading.buyAll} onSell={trading.sellAll} />
//         </div>
//       </div>
//     </main>
//   );
// }

"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import dynamic from "next/dynamic";
import TopDashboard from "./components/TopDashboard";
import NewsFeed from "./components/NewsFeed";
import TradeConsole from "./components/TradeConsole";
import useTradingLogic from "./hooks/useTradingLogic";
import BreakingNewsModal, { GameEvent, NewsDetail } from "./components/BreakingNewsModal";
// 💡 1. 在顶部添加导入
import ReportModal from "./components/ReportModal";
import { ExtractedFeatures, PersonalityProfile } from "./api/game/utils/analyzer";
import { UserDecision } from "./api/game/store";
// 💡 导入合并后的 180 条新闻库
import newsLibrary from "./level_config.json"; 

// 💡 2. 定义报告数据接口
interface GameReportData {
  features: ExtractedFeatures;
  profile: PersonalityProfile;
  rawDecisions: UserDecision[]; // 💡 新增
  scores: {                      // 💡 新增
    returnRate: string;
    decisiveness: string;
  };
  aiReport: string;
  knowledgeList?: string[]; // 💡 新增：金融知识列表
}

const START_TIMESTAMP = 1175472000; 
const DAY_SECONDS = 86400;

const Chart = dynamic(() => import("./components/Chart"), { 
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" /> 
});

type Candle = { time: number; open: number; high: number; low: number; close: number; };

export default function Page() {
  const [mounted, setMounted] = useState(false);
  const [gameTime, setGameTime] = useState(10);
  const [isPaused, setIsPaused] = useState(false);
  const [candles, setCandles] = useState<Candle[]>([]);
  
  const [nextNewsIn, setNextNewsIn] = useState(15); 
  const [marketMomentum, setMarketMomentum] = useState(0);
  const [visibleNews, setVisibleNews] = useState<NewsDetail[]>([]);
  const [activeModalEvent, setActiveModalEvent] = useState<GameEvent | null>(null);

  const [showReport, setShowReport] = useState(false); // 控制报告展示
  const [showTerminateWarning, setShowTerminateWarning] = useState(false); // 控制倒计时提醒弹窗
  // const [reportData, setReportData] = useState<any>(null); // 存储后端返回的分析结果
  // 💡 3. 使用具体类型替换 any
  const [reportData, setReportData] = useState<GameReportData | null>(null);
  const trading = useTradingLogic(100000);
  const lastPrice = useMemo(() => candles[candles.length - 1]?.close ?? 100, [candles]);

  // 💡 计算剩余建议游戏时间（3分钟 = 180秒）
  const MIN_PLAY_TIME = 180;
  const remainingTime = Math.max(0, MIN_PLAY_TIME - gameTime);

  // 💡 处理 terminate 按钮点击
  const handleTerminateClick = () => {
    if (gameTime < MIN_PLAY_TIME) {
      setShowTerminateWarning(true); // 显示警告弹窗
    } else {
      finishGame(); // 直接结束
    }
  };

  // 💡 结算游戏函数
  const finishGame = async () => {
    setIsPaused(true); // 先停住时间

    try {
      const response = await fetch('/api/game/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: "player_1",
          initialCash: 100000, 
          finalCash: trading.cash + (trading.positionSize * lastPrice) // 计算当前总资产
        })
      });
      const result = await response.json();
      
      if (result.success && result.data) {
        setReportData(result.data);
        setShowReport(true); // 开启报告弹窗
      }else {
      alert("报告生成失败，请检查控制台。");
    }
    } catch (e) {
      console.error("生成报告失败:", e);
    }
  };
  
  // --- 💡 1. 修复同步渲染报错：使用 requestAnimationFrame ---
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setMounted(true); // 延迟到下一帧更新，避开级联渲染报错
      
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

  // --- 2. 随机新闻生成与价格演化逻辑 ---
  useEffect(() => {
    if (!mounted || isPaused) return;

    const ticker = setInterval(() => {
      setGameTime(prev => prev + 1);

      setNextNewsIn(prevCount => {
        if (prevCount <= 1) {
          // 💡 随机抽取并强制转换类型，确保属性完整性
          const selectedNews = newsLibrary[Math.floor(Math.random() * newsLibrary.length)] as NewsDetail;
          // 💡 核心修复：创建一个带唯一 key 的副本
          
    // 使用当前游戏时间 + 随机数，确保即便同一秒抽中两次也不会重复
          const newsWithUniqueKey = {
            ...selectedNews,
            displayKey: `${selectedNews.news_id}-${gameTime}-${Math.random()}`
          };
// 💡 修正 1：线性分摊冲击 (Divide by 12)
          // 将 12% 的总冲击力分摊到大约 10-15 秒内释放，而不是一次性塞入动量
          const distributedImpact = (selectedNews.impact_score || -0.015) / 12;
          setMarketMomentum(m => m + distributedImpact);

// 💡 4. 判断重要性：绝对值 >= 0.08 触发强制决策
        const isHighImpact = Math.abs(selectedNews.impact_score || 0) >= 0.08;

        if (isHighImpact) {
          setIsPaused(true);
          modalStartTime.current = Date.now(); // 记录弹窗打开时间用于后端分析
          setActiveModalEvent({
            step: 0,
            time_stamp: "重大信号",
            trigger_time_sec: gameTime,
            news: [selectedNews]
          });
        }

        // 💡 5. 推送至侧边栏 (最新置顶)
        setVisibleNews(v => [newsWithUniqueKey, ...v.slice(0, 19)]);
        
        // 💡 6. 设定高频释放间隔：每 2-6 秒释放一次
        return Math.floor(Math.random() * 2) + 9; 
      }
      return prevCount - 1;
    });

    // --- 股价生成部分 (维持 0.65 衰减率，确保波动自然) ---
    setCandles(prev => {
      const last = prev[prev.length - 1];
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
  }, 1000);

    return () => clearInterval(ticker);
  }, [mounted, isPaused, marketMomentum, nextNewsIn, gameTime]);

  // 💡 1. 在组件顶部添加一个 useRef 来记录弹窗打开的时间
  const modalStartTime = useRef<number>(0);

  // // ... 在你的触发弹窗逻辑中记录起始时间
  // if (isHighImpact) {
  //   setIsPaused(true);
  //   modalStartTime.current = Date.now(); // 记录当前时间
  //   setActiveModalEvent({ ... });
  // }
  // 💡 封装统一的手动交易记录函数
const handleManualTrade = async (action: 'BUY' | 'SELL') => {
  // 1. 执行本地交易逻辑
  if (action === 'BUY') trading.buyAll();
  if (action === 'SELL') trading.sellAll();

  // 2. 上报后端：将新闻相关字段设为 "MANUAL"
  try {
    await fetch('/api/game/log-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: "player_1",
        newsId: "MANUAL_TRADE", // 标记为手动操作
        action: action,
        hesitationMs: 0,        // 手动交易不计算弹窗犹豫时间
        currentPrice: lastPrice,
        pnlPercent: trading.plPercent,
        newsImpact: 0,          // 无新闻直接冲击
        eventType: "MANUAL"
      })
    });
    console.log(`[Manual Trade Logged] ${action} at ${lastPrice}`);
  } catch (e) {
    console.error("记录手动交易失败:", e);
  }
};
  const handleDecision = async(action: 'BUY' | 'SELL' | 'STAY') => {
    // 计算犹豫时间：当前时间 - 弹窗打开时间
  const hesitation = Date.now() - modalStartTime.current; // 💡 现在有了定义
    if (action === 'BUY') trading.buyAll();
    if (action === 'SELL') trading.sellAll();
    // 💡 2. 发送给后端记录
    await fetch('/api/game/log-action', {
    method: 'POST',
    body: JSON.stringify({
      sessionId: "player_1", // 暂时硬编码
      newsId: activeModalEvent?.news[0].news_id,
      action: action,
      hesitationMs: hesitation,
      currentPrice: lastPrice,
      pnlPercent: trading.plPercent,
      newsImpact: activeModalEvent?.news[0].impact_score,
      eventType: activeModalEvent?.news[0].event_type
    })
  });
    setActiveModalEvent(null);
    setIsPaused(false);
  };

  useEffect(() => {
    if (lastPrice) trading.updatePrice(lastPrice);
  }, [lastPrice, trading]);

  if (!mounted) return <div className="min-h-screen bg-black" />;

  return (
    <main className="min-h-screen p-6 bg-[#0a0a0a] text-gray-100 font-mono relative overflow-hidden">
      {/* 💡 顶部仪表盘右侧加入控制按钮 */}
      <div className="absolute top-6 right-6 flex gap-3 z-50">
        <button 
          onClick={() => setIsPaused(!isPaused)}
          className={`px-4 py-1 text-xs font-bold border ${isPaused ? 'bg-blue-600 border-blue-400' : 'border-gray-600 hover:bg-gray-800'} transition-all`}
        >
          {isPaused ? '▶ RESUME' : '⏸ PAUSE'}
        </button>
        <button 
          onClick={handleTerminateClick}
          className="px-4 py-1 text-xs font-bold bg-red-600 border border-red-400 hover:bg-red-700 transition-all text-white relative"
        >
          ⏹ TERMINATE & REPORT
          {remainingTime > 0 && (
            <span className="ml-2 text-yellow-300">({Math.floor(remainingTime / 60)}:{String(remainingTime % 60).padStart(2, '0')})</span>
          )}
        </button>
      </div>

      {/* 💡 倒计时警告弹窗 */}
      {showTerminateWarning && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-yellow-600 p-6 max-w-md">
            <h3 className="text-yellow-500 font-bold text-lg mb-4">⚠️ 游戏时间不足</h3>
            <p className="text-gray-300 text-sm mb-4">
              为了生成更准确的分析报告，建议游戏时间至少达到 <span className="text-yellow-400 font-bold">3分钟</span>。
            </p>
            <p className="text-gray-400 text-sm mb-6">
              当前已游玩：<span className="text-white font-mono">{Math.floor(gameTime / 60)}分{gameTime % 60}秒</span>
              <br />
              建议再玩：<span className="text-yellow-400 font-mono">{Math.floor(remainingTime / 60)}分{remainingTime % 60}秒</span>
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowTerminateWarning(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm font-bold"
              >
                继续游戏
              </button>
              <button 
                onClick={() => { setShowTerminateWarning(false); finishGame(); }}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold"
              >
                仍然结束
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 报告弹窗组件 (稍后创建) */}
      {showReport && reportData && (
        <ReportModal data={reportData} onClose={() => {setShowReport(false); window.location.reload();}} />
      )}
      <BreakingNewsModal isOpen={!!activeModalEvent} eventData={activeModalEvent} onDecision={handleDecision} />
      
      <TopDashboard totalPL={trading.plPercent} entryPrice={trading.entryPrice} currentPrice={lastPrice} cash={trading.cash} />

      <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-4 mt-6">
        {/* 💡 修复 2：增加 gap-8 和 pb-6，防止交易按钮遮挡日期 */}
        <div className="col-span-8 flex flex-col gap-8">
          <div className="border border-[#1f1f1f] bg-[#0d0d0d] h-[500px] pb-6 overflow-hidden relative">
            <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
              <span className="text-xs font-bold text-gray-400 uppercase">模拟引擎 // DYNAMIC ACTION</span>
              {/* <div className="ml-auto text-[10px] text-blue-500 font-bold">NEXT SIGNAL: {nextNewsIn}S</div> */}
            </div>
            <div className="h-[calc(100%-40px)] relative">
              <Chart data={candles} />
            </div>
          </div>

          <TradeConsole 
            // cash={trading.cash} positionSize={trading.positionSize} 
            // entryPrice={trading.entryPrice} currentPrice={lastPrice} 
            // plPercent={trading.plPercent} onBuy={trading.buyAll} onSell={trading.sellAll} 
              cash={trading.cash} 
              positionSize={trading.positionSize} 
              entryPrice={trading.entryPrice} 
              currentPrice={lastPrice} 
              plPercent={trading.plPercent} 
              // 💡 修改这里：使用我们包装好的 handleManualTrade
              onBuy={() => handleManualTrade('BUY')} 
              onSell={() => handleManualTrade('SELL')}
          />
        </div>

        <div className="col-span-4 border border-[#1f1f1f] bg-[#0d0d0d] h-[740px] overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-[#1f1f1f] bg-[#141414] text-xs font-bold text-red-500 flex justify-between uppercase">
            <span className="animate-pulse">Live Feed</span>
            <span className="text-gray-600 font-normal">Buffer ({visibleNews.length})</span>
          </div>
          <div className="flex-1 p-3 overflow-hidden">
            <NewsFeed news={visibleNews} /> 
          </div>
        </div>
      </div>
    </main>
  );
}