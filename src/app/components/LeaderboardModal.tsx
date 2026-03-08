"use client";

import React, { useMemo } from "react";
import { LeaderboardEntry } from "../types/game";

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRank?: number;
  currentPlayerId?: string;
  entries: LeaderboardEntry[];
  isLoading?: boolean;
  error?: string;
}

export default function LeaderboardModal({
  isOpen,
  onClose,
  currentRank,
  currentPlayerId,
  entries,
  isLoading = false,
  error = ''
}: LeaderboardModalProps) {
  const formatGameTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}分${secs}秒`;
  };

  const visibleEntries = useMemo(() => entries.slice(0, 20), [entries]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[450] flex items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#333] p-6 max-w-2xl w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-yellow-400">🏆 排行榜</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-sm">关闭</button>
        </div>
        <div className="text-sm text-gray-300 space-y-2 mb-4">
          <p>你的排名：<span className="text-white font-bold">{currentRank ? `第 ${currentRank} 名` : "—"}</span></p>
          <p>玩家编号：<span className="text-white font-mono">{currentPlayerId || "—"}</span></p>
        </div>

        {isLoading && (
          <p className="text-xs text-gray-500">排行榜加载中...</p>
        )}

        {error && !isLoading && (
          <p className="text-xs text-red-400">{error}</p>
        )}

        {!isLoading && !error && (
          <div className="border border-[#333] rounded-sm overflow-hidden">
            <div className="grid grid-cols-[60px_1fr_140px_120px] bg-[#101010] text-xs text-gray-400 px-3 py-2">
              <span>排名</span>
              <span>昵称</span>
              <span>游戏时长</span>
              <span>收益率</span>
            </div>
            <div className="max-h-64 overflow-y-auto text-sm">
              {visibleEntries.map((entry, index) => (
                <div key={entry.id} className="grid grid-cols-[60px_1fr_140px_120px] px-3 py-2 border-t border-[#222]">
                  <span className="text-gray-400">#{index + 1}</span>
                  <span className="text-white">{entry.nickname}</span>
                  <span className="text-gray-300">{formatGameTime(entry.gameTime)}</span>
                  <span className={entry.returnRate >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {entry.returnRate >= 0 ? '+' : ''}{entry.returnRate.toFixed(2)}%
                  </span>
                </div>
              ))}
              {visibleEntries.length === 0 && (
                <div className="px-3 py-4 text-center text-gray-500">暂无排行榜数据</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
