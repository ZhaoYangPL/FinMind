"use client";

import React from "react";

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRank?: number;
  currentPlayerId?: string;
}

export default function LeaderboardModal({
  isOpen,
  onClose,
  currentRank,
  currentPlayerId
}: LeaderboardModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[450] flex items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#333] p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-yellow-400">🏆 排行榜</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-sm">关闭</button>
        </div>
        <div className="text-sm text-gray-300 space-y-2">
          <p>你的排名：<span className="text-white font-bold">{currentRank ? `第 ${currentRank} 名` : "—"}</span></p>
          <p>玩家编号：<span className="text-white font-mono">{currentPlayerId || "—"}</span></p>
        </div>
        <p className="mt-4 text-xs text-gray-500">排行榜详情将在后续版本中展示。</p>
      </div>
    </div>
  );
}
