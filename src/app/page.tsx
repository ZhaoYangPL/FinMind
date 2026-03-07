"use client";

import React, { useEffect, useRef, useState } from "react";
import TradeConsole from "./components/TradeConsole";
import useTradingLogic from "./hooks/useTradingLogic";
import BreakingNewsModal from "./components/BreakingNewsModal";
import ReportModal from "./components/ReportModal";
import LeaderboardConfirmModal from "./components/LeaderboardConfirmModal";
// LeaderboardModal fallback: small in-file component to avoid missing external module
const LeaderboardModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  currentRank?: number;
  currentPlayerId?: string;
}> = ({ isOpen, onClose, currentRank, currentPlayerId }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
      <div className="bg-[#0d1117] p-6 rounded shadow-lg max-w-md w-full">
        <h3 className="text-lg font-bold mb-2">排行榜</h3>
        <div className="text-sm text-gray-300 mb-2">您的排名: {currentRank ?? '-'}</div>
        <div className="text-sm text-gray-300">玩家 ID: {currentPlayerId || '-'}</div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
import useGameEngine from "./hooks/useGameEngine";
import GameHeader from "./components/GameHeader";
import MarketChart from "./components/MarketChart";
import NewsPanel from "./components/NewsPanel";
// Simple inline Toast component to avoid missing module.
// Accepts: message?: string, type?: 'success'|'error'|'info', visible?: boolean
const Toast: React.FC<{ message?: string; type?: 'success' | 'error' | 'info'; visible?: boolean }> = ({ message, type = 'info', visible }) => {
  if (!visible || !message) return null;
  const bgClass = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-4 py-2 rounded shadow ${bgClass} text-white`}>
      <div className="text-sm font-medium">{message}</div>
    </div>
  );
};

// Local fallback useToast hook (keeps API compatible with missing ./hooks/useToast)
const DEFAULT_TOAST_DURATION = 3000;
function useToast() {
  const [toast, setToast] = useState<{
    message?: string;
    type?: 'success' | 'error' | 'info';
    visible: boolean;
    duration?: number;
  }>({ message: '', type: 'info', visible: false, duration: DEFAULT_TOAST_DURATION });

  useEffect(() => {
    if (!toast.visible) return;
    const t = setTimeout(() => setToast(prev => ({ ...prev, visible: false })), toast.duration ?? DEFAULT_TOAST_DURATION);
    return () => clearTimeout(t);
  }, [toast.visible, toast.duration]);

  const showToast = (message?: string, type: 'success' | 'error' | 'info' = 'info', duration = DEFAULT_TOAST_DURATION) => {
    setToast({ message, type, visible: true, duration });
  };

  return { toast, showToast };
}

import { GameReportData, UserDecision } from "./types/game";
import { TradeMarker } from "./components/Chart"; // 💡 导入 TradeMarker 类型
// 定义游戏提交数据的接口，以修复 GameSubmitPayload 缺失的问题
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
  } = useGameEngine();

  const { startOnboarding } = useOnboarding(mounted, setIsPaused); // 💡 Pass setIsPaused

  // 💡 AI助手状态管理
  const {
    isOpen: isAIAssistantOpen,
    messages: aiMessages,
    inputValue: aiInputValue,
    setInputValue: setAIInputValue,
    isLoading: isAILoading,
    toggleChat: toggleAIChat,
    sendMessage: sendAIMessage
  } = useAIAssistant({
    onOpen: () => setIsPaused(true),  // 打开AI助手时暂停游戏
    onClose: () => setIsPaused(false) // 关闭AI助手时恢复游戏
  });

  const [showReport, setShowReport] = useState(false);
  const [showTerminateWarning, setShowTerminateWarning] = useState(false);
  const [reportData, setReportData] = useState<GameReportData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false); // 💡 新增加载状态
  const [advisorVisible, setAdvisorVisible] = useState(false); // 💡 Advisor visibility state
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1); // 游戏速度倍数
  
  // 🏆 排行榜相关状态
  const [showLeaderboardConfirm, setShowLeaderboardConfirm] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [currentRank, setCurrentRank] = useState<number | undefined>();
  const [currentPlayerId, setCurrentPlayerId] = useState<string>('');
  const [pendingReturnRate, setPendingReturnRate] = useState(0);
  const [leaderboardError, setLeaderboardError] = useState('');  // 🏆 服务器错误信息
  
  const trading = useTradingLogic(100000);
  
  // 💡 Local Decision Log
  const decisionsRef = useRef<UserDecision[]>([]);
  
  // 💡 Toast 状态管理
  const { toast, showToast } = useToast();
  
  // 💡 交易标记存储（使用 ref 确保位置固定不变）
  // 一旦标记创建，其时间戳就不会再改变，防止随 candles 更新而漂移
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

  // 💡 添加交易标记的函数（在交易发生时立即确定时间戳，不再改变）
  const addTradeMarker = (action: 'BUY' | 'SELL', percentage: number, price: number) => {
    const now = Date.now();
    const decisionTime = Math.floor(now / 1000);
    
    // 找到最接近当前时间的 K 线（确保标记精确对应时间点）
    // 使用当前可见的最后一个 K 线，或找到时间最接近的 K 线
    let markerTime = decisionTime;
    
    if (candles && candles.length > 0) {
      // 找到时间最接近的 K 线（向前查找，确保标记在正确的 K 线上）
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
      
      // 使用找到的 K 线时间，确保标记固定在这个时间点
      markerTime = closestCandle.time;
    }
    
    // 创建标记并存储（时间戳一旦确定就不再改变）
    const marker: TradeMarker = {
      time: markerTime,
      position: action === 'BUY' ? 'belowBar' : 'aboveBar',
      action,
      percentage,
      price
    };
    
    tradeMarkersRef.current = [...tradeMarkersRef.current, marker];
    forceUpdate(v => v + 1); // 触发重新渲染
  };

  // Auto-show advisor when message updates
  useEffect(() => {
    if (advisorMessage) {
      setAdvisorVisible(true);
    }
  }, [advisorMessage]);

  const MIN_PLAY_TIME = 180;
  const remainingTime = Math.max(0, MIN_PLAY_TIME - gameTime);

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
        
        // 🏆 检查是否满足排行榜条件（游戏时长>=3分钟）
        if (gameTime >= MIN_PLAY_TIME) {
          // 计算收益率
          const returnRate = parseFloat(result.data.scores.returnRate);
          setPendingReturnRate(returnRate);
          // 延迟显示排行榜确认框（等报告弹窗关闭后）
        }
      } else {
        alert("报告生成失败，请检查控制台。");
      }
    } catch (e) {
      console.error("生成报告失败:", e);
    } finally {
      setIsGenerating(false); // 💡 结束生成
    }
  };

  // 🏆 上传排行榜
  const handleLeaderboardUpload = async (nickname: string) => {
    setIsUploading(true);
    setLeaderboardError('');  // 清除之前的错误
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
        setShowLeaderboardConfirm(false);
      } else {
        // 🏆 显示错误信息，不关闭弹窗让用户重新输入
        setLeaderboardError(result.error || '上传失败');
      }
    } catch (e) {
      console.error('上传排行榜失败:', e);
      setLeaderboardError('网络错误，请稍后重试');
    } finally {
      setIsUploading(false);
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
      pnl: 0, // Calculate if possible, or leave for backend
      percentage  // 💡 添加交易百分比
    };
    
    decisionsRef.current.push(decision);
    
    // 💡 添加交易标记（时间戳一旦确定就固定不变）
    addTradeMarker(action, percentage, lastPrice);
    
    // 💡 显示操作成功提示
    const actionText = action === 'BUY' ? '买入' : '卖出';
    showToast(`操作成功：${actionText} ${(percentage * 100).toFixed(0)}% 资金`, 'success');
    
    console.log(`[Manual Trade Logged] ${action} ${percentage * 100}% at ${lastPrice}`);
  };

  // 💡 修复：更新 handleDecision 以使用新的 API
  const handleDecision = (action: 'BUY' | 'SELL' | 'STAY') => {
    const hesitation = Date.now() - modalStartTime.current;
    
    // 弹窗决策默认全仓 (100%)
    if (action === 'BUY') trading.handleBuy(1.0);
    if (action === 'SELL') trading.handleSell(1.0);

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
      percentage: action !== 'STAY' ? 1.0 : undefined  // 💡 弹窗决策为 100%
    };

    decisionsRef.current.push(decision);
    
    // 💡 添加交易标记（仅对 BUY 和 SELL 操作）
    if (action !== 'STAY') {
      addTradeMarker(action, 1.0, lastPrice);
    }
    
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

      {showReport && reportData && (
        <ReportModal 
          data={reportData} 
          onClose={() => {
            setShowReport(false);
            // 🏆 关闭报告后，如果满足条件则弹出排行榜确认框
            if (gameTime >= MIN_PLAY_TIME) {
              setShowLeaderboardConfirm(true);
            } else {
              window.location.reload();
            }
          }} 
        />
      )}
      
      {/* 🏆 排行榜上传确认弹窗 */}
      <LeaderboardConfirmModal
        isOpen={showLeaderboardConfirm}
        returnRate={pendingReturnRate}
        gameTime={gameTime}
        onConfirm={handleLeaderboardUpload}
        onDecline={() => {
          setShowLeaderboardConfirm(false);
          setLeaderboardError('');  // 清除错误
          window.location.reload();
        }}
        isUploading={isUploading}
        serverError={leaderboardError}
      />
      
      {/* 🏆 排行榜展示弹窗 */}
      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentRank={currentRank}
        currentPlayerId={currentPlayerId}
      />
      
      <BreakingNewsModal isOpen={!!activeModalEvent} eventData={activeModalEvent} onDecision={handleDecision} />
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
        onShowGuide={startOnboarding} // 💡 Pass function
        speedMultiplier={speedMultiplier}
        onSpeedChange={(v: number) => setSpeedMultiplier(v)}
      />

      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 mt-4">
        {/* Left Column: Chart & Controls */}
        <div className="lg:col-span-8 flex flex-col gap-3 lg:gap-4">
          <div className="relative group">
            <MarketChart data={candles} markers={tradeMarkersRef.current} id="onboarding-market-chart" />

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
      
      {/* 🤖 AI助手组件 */}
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

      {/* 🏆 排行榜悬浮按钮 */}
      <button
        onClick={() => setShowLeaderboard(true)}
        className="fixed bottom-6 right-24 z-50 w-14 h-14 bg-yellow-600 hover:bg-yellow-500 text-black rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110"
        title="查看排行榜"
      >
        <span className="text-2xl">🏆</span>
      </button>
      
      {/* 💡 Toast 提示组件 */}
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
    </main>
  );
}
