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
  speedMultiplier: number;
  onSpeedChange: (value: number) => void;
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
  remainingTime,
  speedMultiplier,
  onSpeedChange,
  dashboardId,
  onShowGuide
}: GameHeaderProps) {
  const speedOptions = [1, 1.5, 2];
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
        <div className="flex items-center gap-1 border border-gray-700 rounded-sm bg-black/40 px-1 py-0.5">
          <span className="px-1 text-[10px] text-gray-400">{speedMultiplier}x</span>
          {speedOptions.map(option => (
            <button
              key={option}
              onClick={() => onSpeedChange(option)}
              className={`px-2 py-0.5 text-[10px] font-bold rounded-sm transition-all ${speedMultiplier === option ? 'bg-emerald-500 text-black' : 'text-gray-300 hover:bg-gray-800'}`}
              title={`切换到 ${option}x 速度`}
            >
              {option}x
            </button>
          ))}
        </div>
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
