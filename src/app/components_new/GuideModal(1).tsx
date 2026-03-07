"use client";

import React from 'react';
import { motion } from 'framer-motion';

interface GuideModalProps {
  isOpen: boolean;
  onStart: () => void;
}

export default function GuideModal({ isOpen, onStart }: GuideModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 backdrop-blur-md p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="max-w-2xl w-full border border-[#333] bg-[#0d0d0d] shadow-2xl"
      >
        {/* 头部 */}
        <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 px-6 py-4 border-b border-[#333]">
          <h1 className="text-2xl font-black text-white italic tracking-tight">
            📚 新手交易指南
          </h1>
          <p className="text-sm text-blue-400 mt-1">
            你的战场：沪深300指数
          </p>
        </div>

        {/* 内容区 */}
        <div className="p-8 space-y-6">
          {/* 什么是沪深300 */}
          <div>
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <span className="text-blue-500">❓</span>
              什么是&quot;沪深300指数&quot;？
            </h2>
            <p className="text-gray-300 leading-relaxed text-[15px]">
              简单来说，它就是这个国家经济健康状况的
              <span className="text-yellow-400 font-bold"> &quot;终极温度计&quot;</span>。
            </p>
          </div>

          {/* 全明星阵容 */}
          <div className="bg-[#141414] p-5 rounded-sm border-l-2 border-blue-600">
            <h3 className="text-sm font-bold text-blue-400 mb-2 uppercase tracking-wider">
              🌟 全明星阵容
            </h3>
            <p className="text-gray-300 text-[14px] leading-relaxed">
              市场专家从全国挑选了规模最大、最赚钱、最具代表性的 
              <span className="text-white font-bold"> 300 家顶级公司</span>
              （比如顶级的银行、最大的电器制造商、最牛的科技巨头），把它们打包成了一个
              <span className="text-green-400"> &quot;超级果篮&quot;</span>。
            </p>
          </div>

          {/* 宏观晴雨表 */}
          <div className="bg-[#141414] p-5 rounded-sm border-l-2 border-purple-600">
            <h3 className="text-sm font-bold text-purple-400 mb-2 uppercase tracking-wider">
              🌦️ 宏观晴雨表
            </h3>
            <p className="text-gray-300 text-[14px] leading-relaxed">
              当国家经济向好、政策扶持时，这 300 家巨头会集体赚钱，指数就会
              <span className="text-red-400 font-bold">上涨</span>；
              当金融危机爆发、大面积失业或巨头破产时，它们会集体遭殃，指数就会
              <span className="text-green-400 font-bold">暴跌</span>。
            </p>
          </div>

          {/* 你的目标 */}
          <div className="bg-gradient-to-r from-red-950/30 to-orange-950/30 p-5 rounded-sm border border-red-900/50">
            <h3 className="text-sm font-bold text-red-400 mb-2 uppercase tracking-wider">
              🎯 你的目标
            </h3>
            <p className="text-gray-300 text-[14px] leading-relaxed">
              你不需要买卖具体的某一个期货或者股票，你只需要根据每天看到的新闻，
              判断这个&quot;超级果篮&quot;整体的价格是会涨还是会跌。
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
              <span className="px-3 py-1 bg-green-900/40 text-green-400 rounded border border-green-700/50">
                预期上涨 → 低价买入，高价卖出
              </span>
              <span className="px-3 py-1 bg-red-900/40 text-red-400 rounded border border-red-700/50">
                预期下跌 → 高价卖出，低价买入
              </span>
            </div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-8 pb-8">
          <button 
            onClick={onStart}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-black text-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] rounded-sm shadow-lg shadow-blue-900/30"
          >
            我已了解，进入战场 →
          </button>
          <p className="text-center text-xs text-gray-600 mt-3">
            建议游戏时长 3 分钟以上，以获得更精准的心理画像分析
          </p>
        </div>
      </motion.div>
    </div>
  );
}
