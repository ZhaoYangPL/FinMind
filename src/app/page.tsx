"use client";

import React, { useEffect, useRef, useState } from "react";
import TradeConsole from "./components/TradeConsole";
import useTradingLogic from "./hooks/useTradingLogic";
import BreakingNewsModal from "./components/BreakingNewsModal";
import ReportModal from "./components/ReportModal";
import LeaderboardConfirmModal from "./components/LeaderboardConfirmModal";
import LeaderboardModal from "./components/LeaderboardModal";
import IntelDecisionModal from "./components/IntelDecisionModal";
import useGameEngine from "./hooks/useGameEngine";
import GameHeader from "./components/GameHeader";
import MarketChart from "./components/MarketChart";
import NewsPanel from "./components/NewsPanel";
import Toast from "./components/Toast";
import useToast from "./hooks/useToast";
import { GameReportData, UserDecision, INTEL_MIN_COST } from "./types/game";
import { TradeMarker } from "./components/Chart";

interface GameSubmitPayload {
  sessionId: string;
  initialCash: number;
  finalCash: number;
  decisions: UserDecision[];
}
import useOnboarding from "./hooks/useOnboarding";
import useRoboAdvisor from "./hooks/useRoboAdvisor";
import AIAssistant from "./components/AIAssistant";
import useAIAssistant from "./hooks/useAIAssistant";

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
    marketMomentum,
    activeIntel,
    setActiveIntel,
    handlePurchaseIntel,
    remainingIntelCount
  } = useGameEngine(speedMultiplier);

  const { startOnboarding } = useOnboarding(mounted, setIsPaused);

  const {
    isOpen: isAIAssistantOpen,
    messages: aiMessages,
    inputValue: aiInputValue,
    setInputValue: setAIInputValue,
    isLoading: isAILoading,
    toggleChat: toggleAIChat,
    sendMessage: sendAIMessage
  } = useAIAssistant({
    onOpen: () => setIsPaused(true),
    onClose: () => setIsPaused(false)
  });

  const [showReport, setShowReport] = useState(false);
  const [showTerminateWarning, setShowTerminateWarning] = useState(false);
  const [reportData, setReportData] = useState<GameReportData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [advisorVisible, setAdvisorVisible] = useState(false);
  
  // 🏆 排行榜相关状态
  const [showLeaderboardConfirm, setShowLeaderboardConfirm] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [currentRank, setCurrentRank] = useState<number | undefined>();
  const [currentPlayerId, setCurrentPlayerId] = useState<string>('');
  const [pendingReturnRate, setPendingReturnRate] = useState(0);
  const [leaderboardError, setLeaderboardError] = useState('');
  const [leaderboardEntries, setLeaderboardEntries] = useState([] as import('./types/game').LeaderboardEntry[]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardFetchError, setLeaderboardFetchError] = useState('');
  
  const trading = useTradingLogic(100000);
  
  // 💡 Local Decision Log
  const decisionsRef = useRef<UserDecision[]>([]);
  
  // 💡 Toast 状态管理
  const { toast, showToast } = useToast();
  
  // 💡 交易标记存储
  const tradeMarkersRef = useRef<TradeMarker[]>([]);
  const [, forceUpdate] = useState(0);

  const { advisorMessage, advisorMood } = useRoboAdvisor({
    currentPrice: lastPrice,
    positionSize: trading.positionSize,
    entryPrice: trading.entryPrice ?? 0,
    pnlPercent: trading.plPercent ?? 0,
    marketMomentum,
    lastDecision: decisionsRef.current[decisionsRef.current.length - 1] || null
  });

  // 💡 添加交易标记的函数
  const addTradeMarker = (action: 'BUY' | 'SELL', percentage: number, price: number) => {
    const now = Date.now();
    const decisionTime = Math.floor(now / 1000);
    
    let markerTime = decisionTime;
    
    if (candles && candles.length > 0) {
      const sortedCandles = [...candles].sort((a, b) => a.time - b.time);
      let closestCandle = sortedCandles[0];
      let minDiff = Math.abs(closestCandle.time - decisionTime);
      
      for (const c of sortedCandles) {
        const diff = Math.abs(c.time - decisionTime);
        if (diff < minDiff) {
          minDiff = diff;
          closestCandle = c;
        }
      }
      
      markerTime = closestCandle.time;
    }
    
    const marker: TradeMarker = {
      time: markerTime,
      position: action === 'BUY' ? 'belowBar' : 'aboveBar',
      action,
      percentage,
      price
    };
    
    tradeMarkersRef.current = [...tradeMarkersRef.current, marker];
    forceUpdate(v => v + 1);
  };

  useEffect(() => {
    if (advisorMessage) {
      setAdvisorVisible(true);
    }
  }, [advisorMessage]);

  const MIN_PLAY_TIME = 180;
  const gameTimeSeconds = Math.floor(gameTime);
  const remainingTime = Math.max(0, MIN_PLAY_TIME - gameTimeSeconds);

  const handleTerminateClick = () => {
    if (gameTimeSeconds < MIN_PLAY_TIME) {
      setShowTerminateWarning(true);
    } else {
      finishGame();
    }
  };

  const finishGame = async () => {
    setIsPaused(true);
    setIsGenerating(true);

    try {
      const computeFinalCash = () => {
        const positionSize = trading.positionSize;
        const entryPrice = trading.entryPrice;
        if (positionSize < 0 && entryPrice) {
          const qty = Math.abs(positionSize);
          return trading.cash + (2 * entryPrice - lastPrice) * qty;
        }
        return trading.cash + (positionSize * lastPrice);
      };

      const payload: GameSubmitPayload = {
        sessionId: "player_1",
        initialCash: 100000,
        finalCash: computeFinalCash(),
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
        
        if (gameTimeSeconds >= MIN_PLAY_TIME) {
          const returnRate = parseFloat(result.data.scores.returnRate);
          setPendingReturnRate(returnRate);
        }
      } else {
        alert("报告生成失败，请检查控制台。");
      }
    } catch (e) {
      console.error("生成报告失败:", e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLeaderboardUpload = async (nickname: string) => {
    setIsUploading(true);
    setLeaderboardError('');
    try {
      const response = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname,
          returnRate: pendingReturnRate,
          gameTime
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setCurrentRank(result.rank);
        setCurrentPlayerId(result.data?.[0]?.id || '');
        showToast(`恭喜！你的排名：第 ${result.rank} 名`, 'success');
      } else {
        setLeaderboardError(result.error || '上传失败');
        showToast(result.error || '上传失败', 'error');
      }
    } catch (e) {
      console.error('上传排行榜失败:', e);
      setLeaderboardError('网络错误，请稍后重试');
      showToast('网络错误，请稍后重试', 'error');
    } finally {
      setIsUploading(false);
      setShowLeaderboardConfirm(false);
      await loadLeaderboard();
      setShowLeaderboard(true);
    }
  };

  const loadLeaderboard = async () => {
    setLeaderboardLoading(true);
    setLeaderboardFetchError('');
    try {
      const response = await fetch('/api/leaderboard');
      const result = await response.json();
      if (result?.success && Array.isArray(result.data)) {
        setLeaderboardEntries(result.data);
      } else {
        setLeaderboardEntries([]);
        setLeaderboardFetchError(result?.error || '获取排行榜失败');
      }
    } catch (e) {
      console.error('获取排行榜失败:', e);
      setLeaderboardEntries([]);
      setLeaderboardFetchError('获取排行榜失败');
    } finally {
      setLeaderboardLoading(false);
    }
  };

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
      ticker: "SPX",
      pnl: 0,
      percentage
    };
    
    decisionsRef.current.push(decision);
    addTradeMarker(action, percentage, lastPrice);
    
    const actionText = action === 'BUY' ? '买入' : '卖出';
    showToast(`操作成功：${actionText} ${(percentage * 100).toFixed(0)}% 资金`, 'success');
    
    console.log(`[Manual Trade Logged] ${action} ${percentage * 100}% at ${lastPrice}`);
  };

  const handleDecision = (action: 'BUY' | 'SELL' | 'STAY', tradePct?: number) => {
    const hesitation = Date.now() - modalStartTime.current;
    const pct = tradePct ?? 1.0;
    
    if (action === 'BUY') trading.handleBuy(pct);
    if (action === 'SELL') trading.handleSell(pct);

    const decision: UserDecision = {
      newsId: activeModalEvent?.news[0].news_id || "UNKNOWN",
      action: action,
      hesitationMs: hesitation,
      currentPrice: lastPrice,
      pnlPercent: trading.plPercent || 0,
      newsImpact: activeModalEvent?.news[0].impact_score || 0,
      eventType: activeModalEvent?.news[0].event_type || "UNKNOWN",
      timestamp: Date.now(),
      relatedNewsContent: activeModalEvent?.news[0].headline,
      percentage: action !== 'STAY' ? pct : undefined
    };

    decisionsRef.current.push(decision);
    
    if (action !== 'STAY') {
      addTradeMarker(action, pct, lastPrice);
    }
    
    setActiveModalEvent(null);
    setIsPaused(false);
  };

  // 💎 处理情报决策
  const handleIntelDecision = (action: 'BUY' | 'SELL' | 'STAY', tradePct?: number) => {
    const pct = tradePct ?? 1.0;
    if (action === 'BUY') trading.handleBuy(pct);
    if (action === 'SELL') trading.handleSell(pct);

    const decision: UserDecision = {
      newsId: activeIntel?.news_id || "INTEL_UNKNOWN",
      action: action,
      hesitationMs: 0,
      currentPrice: lastPrice,
      pnlPercent: trading.plPercent || 0,
      newsImpact: activeIntel?.impact_score || 0,
      eventType: activeIntel?.event_type || "PAID_INTEL",
      timestamp: Date.now(),
      relatedNewsContent: activeIntel?.headline,
      percentage: action !== 'STAY' ? pct : undefined
    };

    decisionsRef.current.push(decision);

    if (action !== 'STAY') {
      addTradeMarker(action, pct, lastPrice);
    }

    setActiveIntel(null);
    setIsPaused(false);

    const actionText = action === 'BUY' ? '加仓' : action === 'SELL' ? '清仓' : '观望';
    showToast(`情报决策：${actionText}`, 'success');
  };

  // 💎 购买情报处理
  const onPurchaseIntel = () => {
    const currentCash = trading.cash;
    const result = handlePurchaseIntel(currentCash);

    if (result.noIntel) {
      showToast('暂无新情报可用', 'error');
    } else if (!result.success) {
      showToast(`现金不足，购买情报需要至少 ${result.cost.toLocaleString()} 元`, 'error');
    } else {
      trading.deductCash(result.cost);
      showToast(`情报购买成功！花费 ${result.cost.toLocaleString()} 元`, 'success');
    }
  };

  useEffect(() => {
    if (lastPrice) trading.updatePrice(lastPrice);
  }, [lastPrice, trading]);

  // 💎 判断是否可以购买情报（最低需要现金且存在情报）
  const canPurchaseIntel = trading.cash >= INTEL_MIN_COST && remainingIntelCount > 0;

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
              当前已游玩：<span className="text-white font-mono">{Math.floor(gameTimeSeconds / 60)}分{gameTimeSeconds % 60}秒</span>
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

      {showReport && reportData && (
        <ReportModal 
          data={reportData} 
          onClose={() => {
            setShowReport(false);
            if (gameTimeSeconds >= MIN_PLAY_TIME) {
              setShowLeaderboardConfirm(true);
            } else {
              window.location.reload();
            }
          }} 
        />
      )}
      
      <LeaderboardConfirmModal
        isOpen={showLeaderboardConfirm}
        returnRate={pendingReturnRate}
  gameTime={gameTimeSeconds}
        onConfirm={handleLeaderboardUpload}
        onDecline={() => {
          setShowLeaderboardConfirm(false);
          setLeaderboardError('');
          loadLeaderboard().then(() => setShowLeaderboard(true));
        }}
        isUploading={isUploading}
        serverError={leaderboardError}
      />
      
      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentRank={currentRank}
        currentPlayerId={currentPlayerId}
        entries={leaderboardEntries}
        isLoading={leaderboardLoading}
        error={leaderboardFetchError}
      />
      
      <BreakingNewsModal isOpen={!!activeModalEvent} eventData={activeModalEvent} onDecision={handleDecision} />

      <IntelDecisionModal
        isOpen={!!activeIntel}
        intel={activeIntel}
        onDecision={handleIntelDecision}
      />
      
      <GameHeader
        totalPL={trading.plPercent}
        entryPrice={trading.entryPrice}
        currentPrice={lastPrice}
        cash={trading.cash}
        isPaused={isPaused}
        onPauseToggle={() => setIsPaused(!isPaused)}
        onTerminate={handleTerminateClick}
        remainingTime={remainingTime}
        dashboardId="onboarding-top-dashboard"
        onShowGuide={startOnboarding}
        onPurchaseIntel={onPurchaseIntel}
        canPurchaseIntel={canPurchaseIntel}
        speedMultiplier={speedMultiplier}
        onSpeedChange={setSpeedMultiplier}
      />

      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 mt-4">
        <div className="lg:col-span-8 flex flex-col gap-3 lg:gap-4">
          <div className="relative group">
            <MarketChart data={candles} markers={tradeMarkersRef.current} id="onboarding-market-chart" />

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
              onBuy={(pct) => handleManualTrade('BUY', pct)} 
              onSell={(pct) => handleManualTrade('SELL', pct)}
              id="onboarding-trade-console"
          />
        </div>

        <div className="lg:col-span-4 min-h-[500px]">
          <NewsPanel news={visibleNews} id="onboarding-news-feed" />
        </div>
      </div>
      
      <AIAssistant
        isOpen={isAIAssistantOpen}
        messages={aiMessages}
        inputValue={aiInputValue}
        isLoading={isAILoading}
        onInputChange={setAIInputValue}
        onSendMessage={(content) => sendAIMessage(content, {
          currentPrice: lastPrice,
          cash: trading.cash,
          positionSize: trading.positionSize,
          plPercent: trading.plPercent,
          gameTime: gameTime
        })}
        onClose={toggleAIChat}
        onClearMessages={() => {}}
        gameContext={{
          currentPrice: lastPrice,
          cash: trading.cash,
          positionSize: trading.positionSize,
          plPercent: trading.plPercent,
          gameTime: gameTime
        }}
      />

      {!isAIAssistantOpen && (
        <button
          onClick={() => toggleAIChat()}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-300 flex items-center justify-center"
          title="AI 助手"
        >
          <span className="text-2xl">🤖</span>
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse"></span>
        </button>
      )}
      
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
    </main>
  );
}
