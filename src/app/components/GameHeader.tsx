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
  gameTime: number;
  remainingTime: number;
  dashboardId?: string;
  onShowGuide?: () => void; // 💡 New Prop
}

export default function GameHeader({
  totalPL,
  entryPrice,
  currentPrice,
  cash,
  isPaused,
  onPauseToggle,
  onTerminate,
  gameTime,
  remainingTime,
  dashboardId,
  onShowGuide
}: GameHeaderProps) {
  return (
    <>
      <div className="absolute top-6 right-6 flex gap-3 z-50">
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
