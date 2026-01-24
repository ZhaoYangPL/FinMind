"use client";

import React from 'react';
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
  onDecision: (action: 'BUY' | 'SELL' | 'STAY') => void;
}

export default function BreakingNewsModal({ isOpen, eventData, onDecision }: ModalProps) {
  if (!isOpen || !eventData || !eventData.news[0]) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-xl w-full border-2 border-red-600 bg-[#0d0d0d] shadow-[0_0_50px_rgba(220,38,38,0.3)]"
      >
        <div className="bg-red-600 px-4 py-1 text-white font-black italic text-sm">
          🚨 BREAKING NEWS // 突发头条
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

          <div className="grid grid-cols-3 gap-4">
            <button 
              onClick={() => onDecision('BUY')}
              className="py-3 bg-red-600 hover:bg-red-700 text-white font-bold transition-all"
            >
              紧急加仓
            </button>
            <button 
              onClick={() => onDecision('SELL')}
              className="py-3 bg-gray-100 hover:bg-white text-black font-bold transition-all"
            >
              全部清仓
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