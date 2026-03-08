"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';

// 💡 1. 定义新闻项接口
export interface NewsDetail {
  news_id: string;
  headline: string;
//   original: string;
  impact_score?: number;
  original?: string;
  clue?: string;
  event_type: string;
  ai_prompt: string;
  explanation?: string;
  displayKey?: string; // 可选字段，用于唯一标识新闻项
}

// 💡 2. 定义事件接口，消除 any
export interface GameEvent {
  step: number;
  time_stamp: string;
  trigger_time_sec: number;
  news: NewsDetail[];
}

interface ModalProps {
  isOpen: boolean;
  eventData: GameEvent | null; // 💡 使用定义的接口代替 any
  onDecision: (action: 'BUY' | 'SELL' | 'STAY', tradePct?: number) => void;
}

export default function BreakingNewsModal({ isOpen, eventData, onDecision }: ModalProps) {
  const presetOptions = [25, 50, 75, 100];
  const [tradePct, setTradePct] = useState(50);

  if (!isOpen || !eventData || !eventData.news[0]) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-xl w-full border-2 border-red-600 bg-[#0d0d0d] shadow-[0_0_50px_rgba(220,38,38,0.3)]"
      >
        <div className="bg-red-600 px-4 py-1 text-white font-black italic text-sm">
          🚨 突发新闻 // 重大市场信号
        </div>

        <div className="p-8">
          {/* 使用接口后，这里会有完美的属性提示 */}
          <h2 className="text-2xl font-bold text-gray-100 mb-6 leading-tight">
            {eventData.news[0].headline}
          </h2>
          
          <div className="bg-[#1a1a1a] p-4 rounded-sm border-l-2 border-gray-500 mb-8">
            <p className="text-sm text-gray-400 italic">
              “{eventData.news[0].ai_prompt}”
            </p>
          </div>

          <details className="mb-6 text-gray-400 text-sm">
            <summary className="cursor-pointer hover:text-gray-300 flex items-center gap-2">
              <span>📚</span>
              查看名词解释
            </summary>
            <p className="mt-2 pl-4 border-l-2 border-gray-600 text-gray-300">
              {eventData.news[0].explanation || '暂无名词解释'}
            </p>
          </details>

          <div className="mb-6">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
              <span>交易比例</span>
              <span className="text-emerald-300 font-semibold">{tradePct}%</span>
            </div>
            <input
              type="range"
              aria-label="交易比例"
              min={10}
              max={100}
              step={5}
              value={tradePct}
              onChange={(event) => setTradePct(Number(event.target.value))}
              className="w-full accent-emerald-500"
            />
            <div className="flex gap-2 mt-3">
              {presetOptions.map(option => (
                <button
                  key={option}
                  onClick={() => setTradePct(option)}
                  className={`px-2 py-1 text-xs font-bold border ${tradePct === option ? 'bg-emerald-500 text-black border-emerald-400' : 'border-gray-700 text-gray-300 hover:bg-gray-800'} transition-all`}
                >
                  {option}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <button 
              onClick={() => onDecision('BUY', tradePct / 100)}
              className="py-3 bg-red-600 hover:bg-red-700 text-white font-bold transition-all"
            >
              加仓 {tradePct}%
            </button>
            <button 
              onClick={() => onDecision('SELL', tradePct / 100)}
              className="py-3 bg-gray-100 hover:bg-white text-black font-bold transition-all"
            >
              减仓 {tradePct}%
            </button>
            <button 
              onClick={() => onDecision('STAY')}
              className="py-3 border border-gray-600 text-gray-400 hover:text-white font-bold transition-all"
            >
              继续观望
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}