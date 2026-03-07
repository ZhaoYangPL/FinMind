"use client";

import React, { useState, useEffect } from 'react';

interface LeaderboardConfirmModalProps {
  isOpen: boolean;
  returnRate: number;      // 收益率（如 12.5 表示 +12.5%）
  gameTime: number;        // 游戏时长（秒）
  onConfirm: (nickname: string) => void;
  onDecline: () => void;
  isUploading?: boolean;
  serverError?: string;    // 🏆 服务器返回的错误信息（如昵称重复）
}

export default function LeaderboardConfirmModal({
  isOpen,
  returnRate,
  gameTime,
  onConfirm,
  onDecline,
  isUploading = false,
  serverError = ''
}: LeaderboardConfirmModalProps) {
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');

  // 🏆 当服务器返回错误时，显示错误信息
  useEffect(() => {
    if (serverError) {
      setError(serverError);
    }
  }, [serverError]);

  // 🏆 弹窗打开时重置状态
  useEffect(() => {
    if (isOpen) {
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // 格式化游戏时长
  const formatGameTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}分${secs}秒`;
  };

  // 格式化收益率
  const formatReturnRate = (rate: number) => {
    const sign = rate >= 0 ? '+' : '';
    return `${sign}${rate.toFixed(2)}%`;
  };

  const handleSubmit = () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError('请输入昵称');
      return;
    }
    if (trimmed.length > 20) {
      setError('昵称最多20个字符');
      return;
    }
    setError('');
    onConfirm(trimmed);
  };

  const returnRateColor = returnRate >= 0 ? 'text-green-400' : 'text-red-400';
  const returnRateBg = returnRate >= 0 ? 'bg-green-900/30' : 'bg-red-900/30';

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#333] p-6 max-w-md w-full mx-4 shadow-2xl">
        {/* 标题 */}
        <div className="text-center mb-6">
          <div className="text-3xl mb-2">🏆</div>
          <h2 className="text-xl font-bold text-yellow-400">恭喜完成挑战！</h2>
          <p className="text-gray-400 text-sm mt-1">你已达到3分钟游戏时长</p>
        </div>

        {/* 成绩展示 */}
        <div className={`${returnRateBg} border border-[#333] p-4 mb-6`}>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-gray-500 text-xs mb-1">投资收益率</p>
              <p className={`text-2xl font-bold ${returnRateColor}`}>
                {formatReturnRate(returnRate)}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">游戏时长</p>
              <p className="text-2xl font-bold text-white">
                {formatGameTime(gameTime)}
              </p>
            </div>
          </div>
        </div>

        {/* 询问上传 */}
        <div className="mb-6">
          <p className="text-gray-300 text-sm mb-4 text-center">
            你是否愿意在排行榜中上传你的昵称和投资成果？
          </p>
          
          <div className="space-y-3">
            <input
              type="text"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError('');
              }}
              placeholder="请输入你的昵称（1-20字符）"
              maxLength={20}
              className="w-full px-4 py-3 bg-[#0a0a0a] border border-[#333] text-white placeholder-gray-500 focus:border-yellow-500 focus:outline-none text-center"
              disabled={isUploading}
            />
            {error && (
              <p className="text-red-400 text-xs text-center">{error}</p>
            )}
            <p className="text-gray-500 text-xs text-center">
              上传内容：昵称 + 投资收益率
            </p>
          </div>
        </div>

        {/* 按钮组 */}
        <div className="flex gap-3">
          <button
            onClick={onDecline}
            disabled={isUploading}
            className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold transition-colors disabled:opacity-50"
          >
            暂不上传
          </button>
          <button
            onClick={handleSubmit}
            disabled={isUploading || !nickname.trim()}
            className="flex-1 px-4 py-3 bg-yellow-600 hover:bg-yellow-500 text-black font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                上传中...
              </span>
            ) : (
              '上传成绩'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
