"use client";

import React from "react";
import dynamic from "next/dynamic";
import StockDanmaku from "./StockDanmaku";
import type { TradeMarker } from "./Chart";

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

type ChartProps = { data: CandleData[]; markers?: TradeMarker[] };

const Chart = dynamic<ChartProps>(() => import("@/app/components/Chart"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#0a0a0a] animate-pulse" />
});

interface MarketChartProps {
  data: CandleData[];
  id?: string;
  marketMomentum?: number;
  markers?: TradeMarker[];
}

export default function MarketChart({ data, id, marketMomentum, markers }: MarketChartProps) {
  return (
    <div
      id={id}
      className="border border-[#1f1f1f] bg-[#0d0d0d] h-[500px] lg:h-[600px] pb-6 overflow-hidden relative transition-all duration-300"
    >
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1f1f1f] bg-[#141414]">
        <span className="text-xs font-bold text-gray-400 uppercase">模拟引擎 // 实时行情</span>
      </div>
      <div className="h-[calc(100%-40px)] relative">
  <Chart data={data} markers={markers} />
        {typeof marketMomentum === "number" && <StockDanmaku marketMomentum={marketMomentum} />}
      </div>
    </div>
  );
}
