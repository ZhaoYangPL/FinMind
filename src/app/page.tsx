"use client";

import React, { useEffect, useRef, useState } from "react";
import TradeConsole from "./components/TradeConsole";
import useTradingLogic from "./hooks/useTradingLogic";
import BreakingNewsModal from "./components/BreakingNewsModal";
import ReportModal from "./components/ReportModal";
import useGameEngine from "./hooks/useGameEngine";
import GameHeader from "./components/GameHeader";
import MarketChart from "./components/MarketChart";
import NewsPanel from "./components/NewsPanel";
import { GameReportData, UserDecision } from "./types/game";
// 定义游戏提交数据的接口，以修复 GameSubmitPayload 缺失的问题
interface GameSubmitPayload {
  sessionId: string;
  initialCash: number;
  finalCash: number;
  decisions: UserDecision[];
}
import useOnboarding from "./hooks/useOnboarding";
import useRoboAdvisor from "./hooks/useRoboAdvisor";

export default function Page() {
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const {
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
  } = useGameEngine(speedMultiplier);

  const { startOnboarding } = useOnboarding(mounted, setIsPaused); // 💡 Pass setIsPaused

  const [showReport, setShowReport] = useState(false);
  const [showTerminateWarning, setShowTerminateWarning] = useState(false);
  const [reportData, setReportData] = useState<GameReportData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false); // 💡 新增加载状态
  const [advisorVisible, setAdvisorVisible] = useState(false); // 💡 Advisor visibility state
  
  const trading = useTradingLogic(100000);
  
  // 💡 Local Decision Log
  const decisionsRef = useRef<UserDecision[]>([]);

  const { advisorMessage, advisorMood } = useRoboAdvisor({
    currentPrice: lastPrice,
    positionSize: trading.positionSize,
    entryPrice: trading.entryPrice ?? 0,
    pnlPercent: trading.plPercent ?? 0,
    marketMomentum,
    lastDecision: decisionsRef.current[decisionsRef.current.length - 1] || null
  });

  // Auto-show advisor when message updates
  useEffect(() => {
    if (advisorMessage) {
      setAdvisorVisible(true);
    }
  }, [advisorMessage]);

  const MIN_PLAY_TIME = 180;
  const remainingTime = Math.max(0, MIN_PLAY_TIME - gameTime);
  const displayGameSeconds = Math.max(0, Math.floor(gameTime));
  const displayRemainingSeconds = Math.max(0, Math.floor(remainingTime));

  const handleTerminateClick = () => {
    if (gameTime < MIN_PLAY_TIME) {
      setShowTerminateWarning(true);
    } else {
      finishGame();
    }
  };

  const finishGame = async () => {
    setIsPaused(true);
    setIsGenerating(true); // 💡 开始生成，显示加载弹窗

    try {
      const payload: GameSubmitPayload = {
        sessionId: "player_1",
        initialCash: 100000,
        finalCash: trading.cash + (trading.positionSize * lastPrice),
        decisions: decisionsRef.current
      };

      const response = await fetch('/api/game/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      
      if (result.success && result.data) {
        setReportData(result.data);
        setShowReport(true);
      } else {
        alert("报告生成失败，请检查控制台。");
      }
    } catch (e) {
      console.error("生成报告失败:", e);
    } finally {
      setIsGenerating(false); // 💡 结束生成
    }
  };

  // 💡 修复：更新 handleManualTrade 以接受百分比
  const handleManualTrade = (action: 'BUY' | 'SELL', percentage: number) => {
    if (action === 'BUY') trading.handleBuy(percentage);
    if (action === 'SELL') trading.handleSell(percentage);

    const decision: UserDecision = {
      newsId: "MANUAL_TRADE",
      action: action,
      hesitationMs: 0,
      currentPrice: lastPrice,
      pnlPercent: trading.plPercent || 0,
      newsImpact: 0,
      eventType: "MANUAL",
      timestamp: Date.now(),
      ticker: "SPX", // Example ticker
      pnl: 0 // Calculate if possible, or leave for backend
    };
    
    decisionsRef.current.push(decision);
    console.log(`[Manual Trade Logged] ${action} ${percentage * 100}% at ${lastPrice}`);
  };

  // 💡 修复：更新 handleDecision 以使用新的 API
  const handleDecision = (action: 'BUY' | 'SELL' | 'STAY', tradePct = 1) => {
    const hesitation = Date.now() - modalStartTime.current;
    
    // 弹窗决策默认全仓 (100%)
    if (action === 'BUY') trading.handleBuy(tradePct);
    if (action === 'SELL') trading.handleSell(tradePct);

    const decision: UserDecision = {
      newsId: activeModalEvent?.news[0].news_id || "UNKNOWN",
      action: action,
  tradePct: action === 'STAY' ? 0 : tradePct,
      hesitationMs: hesitation,
      currentPrice: lastPrice,
      pnlPercent: trading.plPercent || 0,
      newsImpact: activeModalEvent?.news[0].impact_score || 0,
      eventType: activeModalEvent?.news[0].event_type || "UNKNOWN",
      timestamp: Date.now(),
      relatedNewsContent: activeModalEvent?.news[0].headline
    };

    decisionsRef.current.push(decision);
    
    setActiveModalEvent(null);
    setIsPaused(false);
  };

  useEffect(() => {
    if (lastPrice) trading.updatePrice(lastPrice);
  }, [lastPrice, trading]);

  if (!mounted) return <div className="min-h-screen bg-black" />;

  return (
    <main className="min-h-screen p-4 md:p-6 bg-[#0a0a0a] text-gray-100 font-mono relative overflow-hidden">
      
      {isGenerating && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/90 backdrop-blur-md">
          <div className="text-center p-8 border border-blue-500/30 bg-[#0d0d0d] rounded-lg shadow-2xl max-w-sm mx-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <h3 className="text-xl font-bold text-blue-400 mb-2">AI 正在深度复盘</h3>
            <p className="text-gray-400 text-sm animate-pulse">
              正在分析您的每一笔交易心理...<br/>
              请耐心等待约 10 秒
            </p>
          </div>
        </div>
      )}

      {showTerminateWarning && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-yellow-600 p-6 max-w-md w-full mx-4">
            <h3 className="text-yellow-500 font-bold text-lg mb-4">⚠️ 游戏时间不足</h3>
            <p className="text-gray-300 text-sm mb-4">
              为了生成更准确的分析报告，建议游戏时间至少达到 <span className="text-yellow-400 font-bold">3分钟</span>。
            </p>
            <p className="text-gray-400 text-sm mb-6">
              当前已游玩：<span className="text-white font-mono">{Math.floor(displayGameSeconds / 60)}分{displayGameSeconds % 60}秒</span>
              <br />
              建议再玩：<span className="text-yellow-400 font-mono">{Math.floor(displayRemainingSeconds / 60)}分{displayRemainingSeconds % 60}秒</span>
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

      {showReport && reportData && (
        <ReportModal data={reportData} onClose={() => {setShowReport(false); window.location.reload();}} />
      )}
      
      <BreakingNewsModal isOpen={!!activeModalEvent} eventData={activeModalEvent} onDecision={handleDecision} />
      
      <GameHeader
        totalPL={trading.plPercent}
        entryPrice={trading.entryPrice}
        currentPrice={lastPrice}
        cash={trading.cash}
        isPaused={isPaused}
        onPauseToggle={() => setIsPaused(!isPaused)}
        onTerminate={handleTerminateClick}
        remainingTime={displayRemainingSeconds}
        speedMultiplier={speedMultiplier}
        onSpeedChange={setSpeedMultiplier}
        dashboardId="onboarding-top-dashboard"
        onShowGuide={startOnboarding} // 💡 Pass function
      />

      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 mt-4">
        {/* Left Column: Chart & Controls */}
        <div className="lg:col-span-8 flex flex-col gap-3 lg:gap-4">
          <div className="relative group">
            <MarketChart
              data={candles}
              id="onboarding-market-chart"
              marketMomentum={Math.max(-100, Math.min(100, marketMomentum * 1000))}
            />

            {/* 🤖 Robo Advisor Alert - Overlay Position */}
            {advisorMessage && advisorVisible && (
              <div className={`absolute bottom-4 left-4 right-4 md:right-auto md:w-96 z-20 p-3 border-l-4 rounded-r shadow-lg backdrop-blur-md animate-fade-in transition-all duration-300 ${
                advisorMood === 'panic' ? 'bg-red-900/80 border-red-500 text-red-200' :
                advisorMood === 'warning' ? 'bg-yellow-900/80 border-yellow-500 text-yellow-200' :
                'bg-blue-900/80 border-blue-500 text-blue-200'
              }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{advisorMood === 'panic' ? '🚨' : advisorMood === 'warning' ? '⚠️' : '💡'}</span>
                    <span className="font-bold text-sm md:text-base">{advisorMessage}</span>
                  </div>
                  <button 
                    onClick={() => setAdvisorVisible(false)}
                    className="text-white/50 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>

          <TradeConsole 
              cash={trading.cash} 
              positionSize={trading.positionSize} 
              entryPrice={trading.entryPrice} 
              currentPrice={lastPrice} 
              plPercent={trading.plPercent} 
              // 💡 修复：传递百分比参数
              onBuy={(pct) => handleManualTrade('BUY', pct)} 
              onSell={(pct) => handleManualTrade('SELL', pct)}
              id="onboarding-trade-console"
          />
        </div>

        {/* Right Column: News Feed */}
        <div className="lg:col-span-4 min-h-[500px]">
          <NewsPanel news={visibleNews} id="onboarding-news-feed" />
        </div>
      </div>
    </main>
  );
}
