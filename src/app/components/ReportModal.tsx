"use client";

import React, { useState } from 'react';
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
  const { profile, features, rawDecisions, scores, aiReport, knowledgeList } = data;
  const [showRawData, setShowRawData] = useState(false);
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);

  const radarMetrics: Metric[] = [
    { label: "逻辑一致性", value: features.logicMatchRate * 100 },
    { label: "抗噪能力", value: features.noiseFilterRate * 100 },
    { label: "决策效率", value: Math.max(0, 100 - (features.avgHesitation / 200)) },
    { label: "风险控制", value: Math.max(0, 100 - (features.lossAversionCount * 25)) },
    { label: "执行稳定性", value: 80 }
  ];

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 200,
        backgroundColor: 'rgba(0,0,0,0.95)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      {/* 弹窗主体 */}
      <div 
        style={{
          width: '100%',
          maxWidth: '1000px',
          maxHeight: 'calc(100% - 32px)',
          backgroundColor: '#0d0d0d',
          border: '1px solid #333',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* 固定头部 - Close按钮 */}
        <div style={{ 
          padding: '16px 24px', 
          borderBottom: '1px solid #333',
          position: 'relative',
          flexShrink: 0
        }}>
          <button 
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              padding: '4px 12px',
              backgroundColor: '#000',
              color: '#888',
              border: '1px solid #444',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            X CLOSE
          </button>
          
          <h1 style={{ 
            fontSize: '28px', 
            fontWeight: 900, 
            color: '#fff',
            fontStyle: 'italic',
            marginRight: '100px'
          }}>
            {profile.label} (画像报告)
          </h1>
          <p style={{ color: '#888', fontSize: '14px', marginTop: '8px', maxWidth: '600px' }}>
            <span style={{ color: '#3b82f6', fontWeight: 'bold' }}>性格分析：</span>
            {profile.label === "直觉系赌徒" 
              ? "你拥有极佳的市场嗅觉，决策速度惊人。但你的交易往往由'生理冲动'驱动而非理性逻辑。"
              : "基于你在模拟环境中的多轮决策行为，你的交易风格趋向于系统化。"}
          </p>
          <button 
            onClick={() => setShowRawData(!showRawData)}
            style={{ color: '#3b82f6', fontSize: '10px', textDecoration: 'underline', marginTop: '8px', cursor: 'pointer', background: 'none', border: 'none' }}
          >
            {showRawData ? '返回灵魂画像' : '科学验证：查看原始决策明细'}
          </button>
        </div>

        {/* 可滚动内容区 */}
        <div style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '24px',
          minHeight: 0
        }}>
          {!showRawData ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              {/* 雷达图 */}
              <div style={{ backgroundColor: '#111', padding: '16px', border: '1px solid #333', display: 'flex', justifyContent: 'center' }}>
                <RadarChart metrics={radarMetrics} />
              </div>
              {/* 维度解释 */}
              <div>
                <h3 style={{ fontSize: '10px', color: '#666', marginBottom: '12px', letterSpacing: '2px' }}>DIMENSION DEFINITIONS // 维度定义</h3>
                <MetricInfo label="逻辑一致性" desc="衡量你的买卖行为是否与新闻逻辑影响数学对齐。" />
                <MetricInfo label="抗噪能力" desc="衡量你在面对无关杂音时的不动如山程度。" />
                <MetricInfo label="决策效率" desc="通过平均反应时间评估你处理突发信息时的吞吐量。" />
                <MetricInfo label="风险控制" desc="记录你死守亏损头寸的频率，即损失厌恶触发次数。" />
                <MetricInfo label="执行稳定性" desc="衡量多轮决策间逻辑的连贯性。" />
              </div>
            </div>
          ) : (
            <RawDataTable decisions={rawDecisions} />
          )}

          {/* AI复盘区 */}
          <div style={{ 
            marginTop: '24px', 
            padding: '20px', 
            background: 'linear-gradient(135deg, rgba(59,130,246,0.1) 0%, transparent 100%)',
            border: '1px solid rgba(59,130,246,0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#3b82f6', borderRadius: '50%' }} />
              <span style={{ color: '#3b82f6', fontSize: '10px', fontWeight: 'bold', letterSpacing: '2px' }}>AI MENTOR ANALYSIS // AI深度复盘</span>
            </div>
            <p style={{ color: '#ddd', fontStyle: 'italic', lineHeight: 1.8 }}>
              你的资产在风暴中变动了 <span style={{ color: '#60a5fa', fontWeight: 'bold' }}>{scores.returnRate}%</span>。
              {aiReport || "导师正在整理复盘笔记..."}
            </p>
          </div>

          {/* 金融知识点 - 使用原生details/summary */}
          {knowledgeList && knowledgeList.length > 0 && (
            <div style={{ 
              marginTop: '24px', 
              background: 'linear-gradient(135deg, rgba(34,197,94,0.1) 0%, transparent 100%)',
              border: '1px solid rgba(34,197,94,0.3)'
            }}>
              <div 
                onClick={() => setKnowledgeOpen(!knowledgeOpen)}
                style={{ 
                  padding: '16px 20px', 
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  userSelect: 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', backgroundColor: '#22c55e', borderRadius: '50%' }} />
                  <span style={{ color: '#22c55e', fontSize: '10px', fontWeight: 'bold', letterSpacing: '2px' }}>
                    FINANCIAL KNOWLEDGE // 本局涉及知识点 ({knowledgeList.length})
                  </span>
                </div>
                <span style={{ color: '#22c55e', transform: knowledgeOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>▼</span>
              </div>
              
              {knowledgeOpen && (
                <div style={{ padding: '0 20px 20px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(34,197,94,0.3)' }}>
                        <th style={{ padding: '8px', textAlign: 'left', color: 'rgba(34,197,94,0.7)', width: '40px' }}>#</th>
                        <th style={{ padding: '8px', textAlign: 'left', color: 'rgba(34,197,94,0.7)' }}>知识点内容</th>
                      </tr>
                    </thead>
                    <tbody>
                      {knowledgeList.map((knowledge, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid rgba(34,197,94,0.15)' }}>
                          <td style={{ padding: '12px 8px', color: '#22c55e', fontWeight: 'bold' }}>{index + 1}</td>
                          <td style={{ padding: '12px 8px', color: '#ccc', lineHeight: 1.6 }}>{knowledge}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricInfo({ label, desc }: { label: string, desc: string }) {
  return (
    <div style={{ 
      backgroundColor: '#1a1a1a', 
      padding: '12px', 
      marginBottom: '8px',
      borderLeft: '2px solid #444'
    }}>
      <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#ddd', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '10px', color: '#666' }}>{desc}</p>
    </div>
  );
}

function RadarChart({ metrics }: { metrics: Metric[] }) {
  const size = 260;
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
    <svg width={size} height={size} style={{ overflow: 'visible' }}>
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
    <div style={{ backgroundColor: '#111', padding: '16px', border: '1px solid #333', maxHeight: '300px', overflowY: 'auto' }}>
      <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #333' }}>
            <th style={{ padding: '8px', textAlign: 'left', color: '#666' }}>事件ID</th>
            <th style={{ padding: '8px', textAlign: 'left', color: '#666' }}>操作</th>
            <th style={{ padding: '8px', textAlign: 'left', color: '#666' }}>反应时</th>
            <th style={{ padding: '8px', textAlign: 'left', color: '#666' }}>盈亏比</th>
          </tr>
        </thead>
        <tbody>
          {decisions.map((d, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #222' }}>
              <td style={{ padding: '8px', color: '#3b82f6', fontFamily: 'monospace' }}>{d.newsId}</td>
              <td style={{ padding: '8px', fontWeight: 'bold', color: d.action === 'BUY' ? '#22c55e' : d.action === 'SELL' ? '#ef4444' : '#666' }}>{d.action}</td>
              <td style={{ padding: '8px', color: '#888' }}>{d.hesitationMs}ms</td>
              <td style={{ padding: '8px', color: d.pnlPercent >= 0 ? '#22c55e' : '#ef4444' }}>{d.pnlPercent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
