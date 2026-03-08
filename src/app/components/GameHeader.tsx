import React from 'react';
import TopDashboard from './TopDashboard';

interface GameHeaderProps {
  totalPL: number | null;
  entryPrice: number | null;
  currentPrice: number;
  cash: number;
  isPaused: boolean;
  onPauseToggle: () => void;
  onTerminate: () => void;
  remainingTime: number;
  dashboardId?: string;
  onShowGuide?: () => void;
  onPurchaseIntel: () => void;
  canPurchaseIntel: boolean;
  speedMultiplier: number;
  onSpeedChange: (speed: number) => void;
}

export default function GameHeader({
  totalPL,
  entryPrice,
  currentPrice,
  cash,
  isPaused,
  onPauseToggle,
  onTerminate,
  remainingTime,
  dashboardId,
  onShowGuide,
  onPurchaseIntel,
  canPurchaseIntel,
  speedMultiplier,
  onSpeedChange
}: GameHeaderProps) {
  return (
    <>
      <div className="absolute top-6 right-6 flex gap-2 z-50 items-center">
        {/* ⏩ 倍速控制 */}
        <div className="flex items-center gap-1 px-2 py-1 border border-gray-700 bg-[#0d0d0d] rounded-sm">
          {[1, 2, 3].map((speed) => (
            <button
              key={speed}
              onClick={() => onSpeedChange(speed)}
              className={`px-2 py-0.5 text-xs font-bold rounded-sm transition-all ${
                speedMultiplier === speed
                  ? 'bg-green-600 text-white'
                  : 'bg-transparent text-gray-300 hover:bg-gray-800'
              }`}
              title={`${speed}倍速`}
            >
              {speed}x
            </button>
          ))}
        </div>

        {/* 💎 购买情报按钮 */}
        <button
          onClick={onPurchaseIntel}
          disabled={!canPurchaseIntel}
          className={`
            flex items-center gap-2 px-4 py-1 transition-all rounded-sm font-bold text-sm
            ${canPurchaseIntel
              ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white hover:scale-105'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }
          `}
          title={canPurchaseIntel ? "购买情报（花费1000-5000现金）" : "现金不足，无法购买情报"}
        >
          <span>🔮</span>
          <span>购买情报</span>
        </button>

        {/* 帮助按钮 */}
        <button 
          onClick={onShowGuide}
          className="px-3 py-1 text-xs font-bold border border-gray-600 hover:bg-gray-800 transition-all text-gray-300 rounded-sm"
          title="重新查看新手指南"
        >
          ?
        </button>

        <button 
          onClick={onPauseToggle}
          className={`px-4 py-1 text-xs font-bold border ${isPaused ? 'bg-blue-600 border-blue-400' : 'border-gray-600 hover:bg-gray-800'} transition-all text-white`}
        >
          {isPaused ? '▶ RESUME' : '⏸ PAUSE'}
        </button>

        <button 
          onClick={onTerminate}
          className="px-4 py-1 text-xs font-bold bg-red-600 border border-red-400 hover:bg-red-700 transition-all text-white relative"
        >
          ⏹ TERMINATE & REPORT
          {remainingTime > 0 && (
            <span className="ml-2 text-yellow-300">({Math.floor(remainingTime / 60)}:{String(remainingTime % 60).padStart(2, '0')})</span>
          )}
        </button>
      </div>
      
      <TopDashboard
        totalPL={totalPL}
        entryPrice={entryPrice}
        currentPrice={currentPrice}
        cash={cash}
        id={dashboardId}
      />
    </>
  );
}
