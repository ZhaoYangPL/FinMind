"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExtractedFeatures, PersonalityProfile } from '../api/game/utils/analyzer';
import { UserDecision } from '../api/game/store'; 

interface Metric {
  label: string;
  value: number;
}

interface ReportModalProps {
  data: {
    features: ExtractedFeatures;
    profile: PersonalityProfile;
    rawDecisions: UserDecision[];
    scores: {
      returnRate: string;
      decisiveness: string;
    };
    aiReport: string;
    knowledgeList?: string[];
  };
  onClose: () => void;
}

export default function ReportModal({ data, onClose }: ReportModalProps) {
  const { profile, features, rawDecisions, scores, aiReport } = data;
  const [showRawData, setShowRawData] = useState(false);

  const radarMetrics: Metric[] = [
    { label: "逻辑一致性", value: features.logicMatchRate * 100 },
    { label: "抗噪能力", value: features.noiseFilterRate * 100 },
    { label: "决策效率", value: Math.max(0, 100 - (features.avgHesitation / 200)) },
    { label: "风险控制", value: Math.max(0, 100 - (features.lossAversionCount * 25)) },
    { label: "执行稳定性", value: 80 }
  ];

  return (
    <div 
      className="absolute inset-0 z-[200] bg-black/95 backdrop-blur-md overflow-hidden"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      {/* 整个弹窗容器 - 使用绝对像素高度 */}
      <div 
        className="absolute inset-4 bg-[#0d0d0d] border border-gray-800 shadow-2xl flex flex-col"
        style={{ maxWidth: '1200px', margin: '16px auto' }}
      >
        {/* 固定头部区域 */}
        <div className="flex-shrink-0 p-6 border-b border-gray-800 relative">
          {/* Close 按钮 */}
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-white bg-black/80 hover:bg-black px-3 py-1 border border-gray-700 transition-all cursor-pointer"
          >
            X CLOSE
          </button>

          {/* 顶部：性格标签 */}
          <div className="pr-24">
            <h1 className="text-3xl font-black italic text-white uppercase tracking-tighter">
              {profile.label} (画像报告)
            </h1>
            <p className="text-gray-400 mt-2 text-sm leading-relaxed max-w-2xl">
              <span className="text-blue-500 font-bold">性格分析：</span>
              {profile.label === "直觉系赌徒" 
                ? "你拥有极佳的市场嗅觉，决策速度惊人。但你的交易往往由'生理冲动'驱动而非理性逻辑。这种闪电式决策在黑天鹅降临时，会让你缺乏足够的避险缓冲空间。"
                : "基于你在模拟环境中的多轮决策行为，你的交易风格趋向于系统化，表现出较强的逻辑自洽性。"}
            </p>
            <button 
              onClick={() => setShowRawData(!showRawData)} 
              className="text-[10px] text-blue-500 underline mt-2 cursor-pointer"
            >
              {showRawData ? '<- 返回灵魂画像' : '科学验证：查看原始决策明细'}
            </button>
          </div>
        </div>

        {/* 可滚动的内容区域 */}
        <div className="flex-1 overflow-y-auto p-6" style={{ minHeight: 0 }}>
          <AnimatePresence mode="wait">
            {!showRawData ? (
              <div className="grid grid-cols-12 gap-6">
                {/* 中部左侧：雷达图展示 */}
                <div className="col-span-12 md:col-span-6 flex flex-col items-center bg-[#111] p-4 border border-gray-800">
                  <RadarChart metrics={radarMetrics} />
                </div>

                {/* 中部右侧：5个方向的科学解释 */}
                <div className="col-span-12 md:col-span-6 space-y-3">
                  <h3 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Dimension Definitions // 维度定义</h3>
                  <div className="grid grid-cols-1 gap-2">
                    <MetricInfo label="逻辑一致性" desc="衡量你的买卖行为是否与新闻逻辑影响（Impact）数学对齐。" />
                    <MetricInfo label="抗噪能力" desc="衡量你在面对无关杂音（Noise）时的不动如山程度。" />
                    <MetricInfo label="决策效率" desc="通过平均反应时间评估你处理突发信息时的吞吐量。" />
                    <MetricInfo label="风险控制" desc="记录你死守亏损头寸的频率，即'损失厌恶'触发次数。" />
                    <MetricInfo label="执行稳定性" desc="衡量多轮决策间逻辑的连贯性，识别是否存在情绪性操作。" />
                  </div>
                </div>
              </div>
            ) : (
              <RawDataTable decisions={rawDecisions} />
            )}
          </AnimatePresence>

          {/* AI 评价展示区 */}
          <div className="mt-6 bg-gradient-to-br from-blue-900/20 to-transparent border border-blue-900/40 p-6">
             <div className="flex items-center gap-3 mb-3">
               <div className="w-2 h-2 bg-blue-500 animate-pulse" />
               <span className="text-blue-500 text-xs font-black uppercase tracking-widest">AI Mentor Analysis // AI 深度复盘</span>
             </div>
             <div className="text-gray-200 font-serif italic text-base leading-relaxed">
               你的资产在风暴中变动了 <span className="text-blue-400 font-bold">{scores.returnRate}%</span>。
               {aiReport || "导师正在整理复盘笔记..."}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricInfo({ label, desc }: { label: string, desc: string }) {
  return (
    <div className="group bg-[#1a1a1a] hover:bg-[#222] p-3 border-l-2 border-gray-700 hover:border-blue-500 transition-all">
      <p className="text-xs font-bold text-gray-200 mb-1">{label}</p>
      <p className="text-[10px] text-gray-500 leading-tight">{desc}</p>
    </div>
  );
}

function RadarChart({ metrics }: { metrics: Metric[] }) {
  const size = 280;
  const center = size / 2;
  const radius = center * 0.7;
  const angleStep = (Math.PI * 2) / metrics.length;
  const points = metrics.map((m, i) => {
    const r = (m.value / 100) * radius;
    const x = center + r * Math.cos(i * angleStep - Math.PI / 2);
    const y = center + r * Math.sin(i * angleStep - Math.PI / 2);
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={size} height={size} className="overflow-visible">
      {[0.2, 0.4, 0.6, 0.8, 1].map(r => (
        <circle key={r} cx={center} cy={center} r={radius * r} fill="none" stroke="#333" strokeDasharray="4" />
      ))}
      <polygon points={points} fill="rgba(59, 130, 246, 0.4)" stroke="#3b82f6" strokeWidth="2" />
      {metrics.map((m, i) => {
        const x = center + (radius + 20) * Math.cos(i * angleStep - Math.PI / 2);
        const y = center + (radius + 15) * Math.sin(i * angleStep - Math.PI / 2);
        return (
          <text key={i} x={x} y={y} fill="#666" fontSize="10" textAnchor="middle">{m.label}</text>
        );
      })}
    </svg>
  );
}

function RawDataTable({ decisions }: { decisions: UserDecision[] }) {
  return (
    <div className="bg-[#111] p-4 border border-gray-800 max-h-[300px] overflow-y-auto">
      <table className="w-full text-[11px] text-left">
        <thead>
          <tr className="text-gray-500 uppercase border-b border-gray-800">
            <th className="p-2">事件ID</th>
            <th className="p-2">操作</th>
            <th className="p-2">反应时</th>
            <th className="p-2">盈亏比</th>
          </tr>
        </thead>
        <tbody>
          {decisions.map((d, i) => (
            <tr key={i} className="border-b border-gray-900 hover:bg-white/5">
              <td className="p-2 text-blue-500 font-mono">{d.newsId}</td>
              <td className={`p-2 font-bold ${d.action === 'BUY' ? 'text-green-500' : d.action === 'SELL' ? 'text-red-500' : 'text-gray-500'}`}>{d.action}</td>
              <td className="p-2">{d.hesitationMs}ms</td>
              <td className={`p-2 ${d.pnlPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>{d.pnlPercent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
