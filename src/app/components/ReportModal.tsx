// "use client";

// import React, { useState } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';
// // 💡 确保导入 UserDecision 以便给表格使用
// import { ExtractedFeatures, PersonalityProfile } from '../api/game/utils/analyzer';
// import { UserDecision } from '../api/game/store'; 

// // 💡 1. 定义雷达图维度接口，解决 ESLint "any" 报错
// interface Metric {
//   label: string;
//   value: number;
// }

// interface ReportModalProps {
//   data: {
//     features: ExtractedFeatures;
//     profile: PersonalityProfile;
//     rawDecisions: UserDecision[]; // 💡 必须在这里声明，否则 RawDataTable 拿不到数据
//     scores: {
//       returnRate: string;
//       decisiveness: string;
//     };
//     aiReport: string;
// };
//   onClose: () => void;
// }

// export default function ReportModal({ data, onClose }: ReportModalProps) {
//   // 💡 2. 核心修复：从 data 中解构出 rawDecisions
//   const { profile, features, rawDecisions,scores,aiReport } = data;
//   const [showRawData, setShowRawData] = useState(false);

//   // 💡 3. 为雷达图构建具体的 Metric 数组
//   const radarMetrics: Metric[] = [
//     { label: "逻辑一致性", value: features.logicMatchRate * 100 },
//     { label: "抗噪能力", value: features.noiseFilterRate * 100 },
//     { label: "决策效率", value: Math.max(0, 100 - (features.avgHesitation / 200)) },
//     { label: "风险控制", value: Math.max(0, 100 - (features.lossAversionCount * 25)) },
//     { label: "执行稳定性", value: 80 }
//   ];

//   return (
// <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 backdrop-blur-md p-6 overflow-y-auto">
//       <motion.div className="max-w-5xl w-full bg-[#0d0d0d] border border-gray-800 shadow-2xl p-8 relative">
        
//         {/* 1. 顶部：增加标签详细解析 */}
//         <div className="grid grid-cols-12 gap-8 mb-8 border-b border-gray-800 pb-8">
//           <div className="col-span-7">
//             <h1 className="text-4xl font-black italic text-white uppercase tracking-tighter">
//               {profile.label} (画像报告)
//             </h1>
//             <p className="text-gray-400 mt-2 text-sm leading-relaxed max-w-xl">
//               <span className="text-blue-500 font-bold">性格分析：</span>
//               {profile.label === "直觉系赌徒" 
//                 ? "你拥有极佳的市场嗅觉，决策速度惊人。但你的交易往往由生理冲动驱动而非深思熟虑。这种“闪电式”决策在黑天鹅降临时，会让你缺乏足够的避险缓冲空间。"
//                 : "基于你在 2008 模拟环境中的 20+ 次决策行为综合判定。"}
//             </p>
//           </div>
//           <div className="col-span-5 flex flex-col justify-end items-end">
//              <button onClick={() => setShowRawData(!showRawData)} className="text-[10px] text-blue-500 underline mb-2">
//                {showRawData ? '← 返回灵魂画像' : '🔍 科学验证：查看原始决策明细'}
//              </button>
//              <button onClick={onClose} className="text-gray-500 hover:text-white">✕ CLOSE</button>
//           </div>
//         </div>

//         {/* 2. 中部：雷达图 + 维度详细解释区 */}
//         <div className="grid grid-cols-12 gap-10">
//           <div className="col-span-6 flex flex-col items-center bg-[#111] p-6 border border-gray-800">
//             <RadarChart metrics={radarMetrics} />
//           </div>

//           {/* 💡 维度解释区：解释这 5 个方向到底在算什么 */}
//           <div className="col-span-6 space-y-4">
//             <h3 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Dimension Definitions // 维度定义</h3>
//             <div className="grid grid-cols-1 gap-2">
//               <MetricInfo label="逻辑一致性" desc="衡量你的买卖行为是否与新闻逻辑影响（Impact）数学对齐。" />
//               <MetricInfo label="抗噪能力" desc="衡量你在面对无关杂音（Noise）时的不动如山程度。" />
//               <MetricInfo label="决策效率" desc="通过犹豫时间（Hesitation）评估你处理复杂信号的吞吐量。" />
//               <MetricInfo label="风险控制" desc="记录你死守亏损头寸的频率，即‘损失厌恶’触发次数。" />
//               <MetricInfo label="执行稳定性" desc="衡量多轮决策间逻辑的连贯性，识别是否存在情绪性调仓。" />
//             </div>
//           </div>
//         </div>

//         {/* 3. 底部：超大 AI 评价展示区 (即 AI Prompt 结果位) */}
//         <div className="mt-10 bg-gradient-to-br from-blue-900/20 to-transparent border border-blue-900/40 p-8">
//            <div className="flex items-center gap-3 mb-4">
//              <div className="w-2 h-2 bg-blue-500 animate-pulse" />
//              <span className="text-blue-500 text-xs font-black uppercase tracking-widest">AI Mentor Analysis // AI 深度复盘</span>
//            </div>
//            <div className="text-gray-200 font-serif italic text-lg leading-relaxed">
//              {/* 💡 这里展示由 LLM 返回的 aiReport */}
//              “ 你的资产在风暴中变动了 {data.scores.returnRate}%。
//              从你的雷达图可以看到，你的逻辑能力极佳，但在 2008 年 9 月雷曼破产的那个瞬间，你的犹豫时间从 0.8s 飙升至 12s。
//              这种生理性的恐慌在数据中留下了清晰的烙印。作为直觉系赌徒，你习惯了顺风局的极速响应，却在逆风局的寒冬里因为缺乏系统化防线而损失惨重...”
//            </div>
//         </div>
//       </motion.div>
//     </div>
//   );
// }
// function MetricInfo({ label, desc }: { label: string, desc: string }) {
//   return (
//     <div className="group bg-[#1a1a1a] hover:bg-[#222] p-3 border-l-2 border-gray-700 hover:border-blue-500 transition-all">
//       <p className="text-xs font-bold text-gray-200 mb-1">{label}</p>
//       <p className="text-[10px] text-gray-500 leading-tight">{desc}</p>
//     </div>
//   );
// }

// // 💡 修正 4：指定 metrics 类型为 Metric[]
// function RadarChart({ metrics }: { metrics: Metric[] }) {
//   const size = 300;
//   const center = size / 2;
//   const radius = center * 0.7;
//   const angleStep = (Math.PI * 2) / metrics.length;

//   const points = metrics.map((m, i) => {
//     const r = (m.value / 100) * radius;
//     const x = center + r * Math.cos(i * angleStep - Math.PI / 2);
//     const y = center + r * Math.sin(i * angleStep - Math.PI / 2);
//     return `${x},${y}`;
//   }).join(" ");

//   return (
//     <svg width={size} height={size} className="overflow-visible">
//       {[0.2, 0.4, 0.6, 0.8, 1].map(r => (
//         <circle key={r} cx={center} cy={center} r={radius * r} fill="none" stroke="#333" strokeDasharray="4" />
//       ))}
//       <polygon points={points} fill="rgba(59, 130, 246, 0.4)" stroke="#3b82f6" strokeWidth="2" />
//       {metrics.map((m, i) => {
//         const x = center + (radius + 20) * Math.cos(i * angleStep - Math.PI / 2);
//         const y = center + (radius + 15) * Math.sin(i * angleStep - Math.PI / 2);
//         return (
//           <text key={i} x={x} y={y} fill="#666" fontSize="10" textAnchor="middle">{m.label}</text>
//         );
//       })}
//     </svg>
//   );
// }

// function RawDataTable({ decisions }: { decisions: UserDecision[] }) {
//   return (
//     <div className="bg-[#111] p-4 border border-gray-800">
//       <table className="w-full text-[11px] text-left">
//         <thead>
//           <tr className="text-gray-500 uppercase border-b border-gray-800">
//             <th className="p-2">事件</th>
//             <th className="p-2">操作</th>
//             <th className="p-2">反应时</th>
//             <th className="p-2">盈亏</th>
//           </tr>
//         </thead>
//         <tbody>
//           {decisions.map((d, i) => (
//             <tr key={i} className="border-b border-gray-900">
//               <td className="p-2 text-blue-500 font-mono">{d.newsId}</td>
//               <td className={`p-2 font-bold ${d.action === 'BUY' ? 'text-green-500' : 'text-red-500'}`}>{d.action}</td>
//               <td className="p-2">{d.hesitationMs}ms</td>
//               <td className="p-2">{d.pnlPercent}%</td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   );
// }

// function StatBox({ label, value }: { label: string, value: string }) {
//   return (
//     <div className="bg-[#141414] p-4 border border-gray-800">
//       <p className="text-gray-500 text-[10px] uppercase">{label}</p>
//       <p className="text-2xl font-mono font-bold text-gray-100">{value}</p>
//     </div>
//   );
// }
"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExtractedFeatures, PersonalityProfile } from '../api/game/utils/analyzer';
import { UserDecision } from '../api/game/store'; 

interface Metric {
  label: string;
  value: number;
}

// 💡 修复核心：在接口中添加 scores 和 aiReport 定义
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
    knowledgeList?: string[]; // 💡 新增：金融知识列表
  };
  onClose: () => void;
}

export default function ReportModal({ data, onClose }: ReportModalProps) {
  // 💡 结构化解构所有属性
  const { profile, features, rawDecisions, scores, aiReport, knowledgeList } = data;
  const [showRawData, setShowRawData] = useState(false);

  const radarMetrics: Metric[] = [
    { label: "逻辑一致性", value: features.logicMatchRate * 100 },
    { label: "抗噪能力", value: features.noiseFilterRate * 100 },
    { label: "决策效率", value: Math.max(0, 100 - (features.avgHesitation / 200)) },
    { label: "风险控制", value: Math.max(0, 100 - (features.lossAversionCount * 25)) },
    { label: "执行稳定性", value: 80 }
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 backdrop-blur-md p-6 overflow-y-auto">
      <motion.div className="max-w-5xl w-full bg-[#0d0d0d] border border-gray-800 shadow-2xl p-8 relative">
        
        {/* 1. 顶部：性格标签与深度定义 */}
        <div className="grid grid-cols-12 gap-8 mb-8 border-b border-gray-800 pb-8">
          <div className="col-span-7">
            <h1 className="text-4xl font-black italic text-white uppercase tracking-tighter">
              {profile.label} (画像报告)
            </h1>
            <p className="text-gray-400 mt-2 text-sm leading-relaxed max-w-xl">
              <span className="text-blue-500 font-bold">性格分析：</span>
              {/* 💡 解释“直觉系赌徒”的深层含义 */}
              {profile.label === "直觉系赌徒" 
                ? "你拥有极佳的市场嗅觉，决策速度惊人。但你的交易往往由‘生理冲动’驱动而非理性逻辑。这种闪电式决策在黑天鹅降临时，会让你缺乏足够的避险缓冲空间。"
                : "基于你在模拟环境中的多轮决策行为，你的交易风格趋向于系统化，表现出较强的逻辑自洽性。"}
            </p>
          </div>
          <div className="col-span-5 flex flex-col justify-end items-end">
             <button onClick={() => setShowRawData(!showRawData)} className="text-[10px] text-blue-500 underline mb-2">
               {showRawData ? '← 返回灵魂画像' : '🔍 科学验证：查看原始决策明细'}
             </button>
             <button onClick={onClose} className="text-gray-500 hover:text-white">✕ CLOSE</button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {!showRawData ? (
            <div className="grid grid-cols-12 gap-10">
              {/* 2. 中部左侧：雷达图展示 */}
              <div className="col-span-6 flex flex-col items-center bg-[#111] p-6 border border-gray-800">
                <RadarChart metrics={radarMetrics} />
              </div>

              {/* 2. 中部右侧：5个方向的科学解释 */}
              <div className="col-span-6 space-y-4">
                <h3 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Dimension Definitions // 维度定义</h3>
                <div className="grid grid-cols-1 gap-2">
                  <MetricInfo label="逻辑一致性" desc="衡量你的买卖行为是否与新闻逻辑影响（Impact）数学对齐。" />
                  <MetricInfo label="抗噪能力" desc="衡量你在面对无关杂音（Noise）时的不动如山程度。" />
                  <MetricInfo label="决策效率" desc="通过平均反应时间评估你处理突发信息时的吞吐量。" />
                  <MetricInfo label="风险控制" desc="记录你死守亏损头寸的频率，即‘损失厌恶’触发次数。" />
                  <MetricInfo label="执行稳定性" desc="衡量多轮决策间逻辑的连贯性，识别是否存在情绪性操作。" />
                </div>
              </div>
            </div>
          ) : (
            <RawDataTable decisions={rawDecisions} />
          )}
        </AnimatePresence>

        {/* 3. 底部：超大 AI 评价展示区 */}
        <div className="mt-10 bg-gradient-to-br from-blue-900/20 to-transparent border border-blue-900/40 p-8">
           <div className="flex items-center gap-3 mb-4">
             <div className="w-2 h-2 bg-blue-500 animate-pulse" />
             <span className="text-blue-500 text-xs font-black uppercase tracking-widest">AI Mentor Analysis // AI 深度复盘</span>
           </div>
           <div className="text-gray-200 font-serif italic text-lg leading-relaxed">
             {/* 💡 使用从 data.scores 和 data.aiReport 中解构出的数据 */}
             “ 你的资产在风暴中变动了 <span className="text-blue-400 font-bold">{scores.returnRate}%</span>。
             {aiReport || "导师正在整理复盘笔记..."} ”
           </div>
        </div>

        {/* 💡 4. 新增：金融知识陈列表 */}
        {knowledgeList && knowledgeList.length > 0 && (
          <div className="mt-8 bg-gradient-to-br from-green-900/20 to-transparent border border-green-900/40 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-2 h-2 bg-green-500 animate-pulse" />
              <span className="text-green-500 text-xs font-black uppercase tracking-widest">Financial Knowledge // 本局涉及知识点</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {knowledgeList.map((knowledge, index) => (
                <div 
                  key={index} 
                  className="flex items-start gap-3 p-3 bg-[#111] border-l-2 border-green-600 hover:bg-[#1a1a1a] transition-all"
                >
                  <span className="text-green-500 font-bold text-sm">{index + 1}.</span>
                  <p className="text-gray-300 text-sm leading-relaxed">{knowledge}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// 子组件定义保持不变
function MetricInfo({ label, desc }: { label: string, desc: string }) {
  return (
    <div className="group bg-[#1a1a1a] hover:bg-[#222] p-3 border-l-2 border-gray-700 hover:border-blue-500 transition-all">
      <p className="text-xs font-bold text-gray-200 mb-1">{label}</p>
      <p className="text-[10px] text-gray-500 leading-tight">{desc}</p>
    </div>
  );
}

function RadarChart({ metrics }: { metrics: Metric[] }) {
  const size = 300;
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
    <div className="bg-[#111] p-4 border border-gray-800 h-[400px] overflow-y-auto">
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