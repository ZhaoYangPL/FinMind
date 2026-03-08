"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { PaidIntel } from '../types/game';

interface IntelDecisionModalProps {
  isOpen: boolean;
  intel: PaidIntel | null;
  onDecision: (action: 'BUY' | 'SELL' | 'STAY', tradePct?: number) => void;
}

export default function IntelDecisionModal({ isOpen, intel, onDecision }: IntelDecisionModalProps) {
  const presetOptions = [25, 50, 75, 100];
  const [tradePct, setTradePct] = useState(50);

  if (!isOpen || !intel) return null;

  // 根据 impact_score 判断情报类型和样式
  const getIntelStyle = (score: number) => {
    if (score > 0.05) {
      return {
        label: '重大利好',
        borderColor: 'border-green-500',
        bgColor: 'bg-green-600',
        shadowColor: 'shadow-[0_0_50px_rgba(34,197,94,0.3)]',
        icon: '🚀'
      };
    }
    if (score > 0) {
      return {
        label: '利好',
        borderColor: 'border-green-400',
        bgColor: 'bg-green-500',
        shadowColor: 'shadow-[0_0_50px_rgba(74,222,128,0.2)]',
        icon: '📈'
      };
    }
    if (score < -0.05) {
      return {
        label: '重大利空',
        borderColor: 'border-red-500',
        bgColor: 'bg-red-600',
        shadowColor: 'shadow-[0_0_50px_rgba(239,68,68,0.3)]',
        icon: '💥'
      };
    }
    if (score < 0) {
      return {
        label: '利空',
        borderColor: 'border-red-400',
        bgColor: 'bg-red-500',
        shadowColor: 'shadow-[0_0_50px_rgba(248,113,113,0.2)]',
        icon: '📉'
      };
    }
    return {
      label: '中性',
      borderColor: 'border-gray-500',
      bgColor: 'bg-gray-600',
      shadowColor: 'shadow-[0_0_50px_rgba(107,114,128,0.2)]',
      icon: '📊'
    };
  };

  const style = getIntelStyle(intel.impact_score);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`max-w-xl w-full border-2 ${style.borderColor} bg-[#0d0d0d] ${style.shadowColor}`}
      >
        <div className={`${style.bgColor} px-4 py-1 text-white font-black italic text-sm flex items-center gap-2`}>
          <span>{style.icon}</span>
          🔮 付费情报 // {style.label}
        </div>

        <div className="p-8">
          <h2 className="text-2xl font-bold text-gray-100 mb-6 leading-tight">
            {intel.headline}
          </h2>
          
          <div className="bg-[#1a1a1a] p-4 rounded-sm border-l-2 border-purple-500 mb-4">
            <p className="text-sm text-gray-400 italic">
              💡 {intel.ai_prompt}
            </p>
          </div>

          <details className="mb-6 text-gray-400 text-sm">
            <summary className="cursor-pointer hover:text-gray-300 flex items-center gap-2">
              <span>📚</span>
              查看名词解释
            </summary>
            <p className="mt-2 pl-4 border-l-2 border-gray-600 text-gray-300">
              {intel.explanation}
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
              className="py-3 bg-green-600 hover:bg-green-700 text-white font-bold transition-all"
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
