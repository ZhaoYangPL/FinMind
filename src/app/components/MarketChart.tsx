import React from 'react';
import dynamic from 'next/dynamic';
import { TradeMarker, IndicatorConfig } from './Chart'; // 💡 导入 TradeMarker 和 IndicatorConfig 类型

// Define the type for candle data
export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;  // 成交量（可选）
}

const Chart = dynamic(() => import("./Chart"), { 
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" /> 
});

interface MarketChartProps {
  data: CandleData[];
  markers?: TradeMarker[];
  indicators?: IndicatorConfig;  // 💡 新增 indicators 属性
  id?: string;
}

export default function MarketChart({ data, markers, indicators, id }: MarketChartProps) {
  return (
    <div id={id} className="border border-[#1f1f1f] bg-[#0d0d0d] h-[500px] lg:h-[600px] pb-6 overflow-hidden relative transition-all duration-300">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
        <span className="text-xs font-bold text-gray-400 uppercase">模拟引擎 // DYNAMIC ACTION</span>
      </div>
      <div className="h-[calc(100%-40px)] relative">
        <Chart data={data} markers={markers} indicators={indicators} />
      </div>
    </div>
  );
}
