"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

interface StockDanmakuProps {
  /**
   * 市场动量（-100 ~ 100），>70 极度看涨，<-30 极度看跌
   */
  marketMomentum: number;
  /**
   * 最大同时存在的弹幕数量（越大越密集）
   */
  maxItems?: number;
  /**
   * 额外样式（用于定位容器）
   */
  className?: string;
}

interface DanmakuItem {
  id: number;
  text: string;
  colorClass: string;
  laneClass: string;
  speedClass: string;
}

// 💡 内置语料池：符合“中国股民”风格的黑话弹幕
const DANMAKU_POOL = {
  bullish: [
    "满仓干！主升浪来了",
    "财富自由就在今天",
    "梭哈，主力抬轿",
    "吃肉时间，别怂",
    "冲冲冲，直接起飞",
    "割肉的人哭晕在厕所",
    "主力拉升，别磨叽",
    "涨停见，兄弟们",
    "抬走空头，继续涨",
    "今天不加仓，明天后悔"
  ],
  neutral: [
    "震荡整理，先观望",
    "缩量横盘，别乱动",
    "K线还没表态",
    "等个信号再说",
    "短线高抛低吸",
    "量能不足，别追",
    "主力在洗盘",
    "盘感一般，先苟住",
    "今天不动，明天再战",
    "看戏ing"
  ],
  bearish: [
    "主力出货，快跑",
    "天台见，割肉",
    "跌麻了，别硬扛",
    "爆仓警告",
    "绿油油一片",
    "止损不丢人",
    "别接飞刀",
    "大盘崩了",
    "砸盘来了，快撤",
    "今天又要吃面"
  ]
};

const clampMomentum = (value: number) => Math.max(-100, Math.min(100, value));

const pickRandom = (items: string[]) => items[Math.floor(Math.random() * items.length)];

export default function StockDanmaku({
  marketMomentum,
  maxItems = 28,
  className = ""
}: StockDanmakuProps) {
  const [items, setItems] = useState<DanmakuItem[]>([]);
  const [allowMotion, setAllowMotion] = useState(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  // 💡 预设 9 条“弹幕轨道”，避免过度重叠（使用 Tailwind 的 top 类）
  const lanes = useMemo(
    () => [
      "top-[6%]",
      "top-[16%]",
      "top-[26%]",
      "top-[36%]",
      "top-[46%]",
      "top-[56%]",
      "top-[66%]",
      "top-[76%]",
      "top-[86%]"
    ],
    []
  );
  const speedClasses = useMemo(
    () => [
      "danmaku-speed-8",
      "danmaku-speed-9",
      "danmaku-speed-10",
      "danmaku-speed-11",
      "danmaku-speed-12",
      "danmaku-speed-13",
      "danmaku-speed-14"
    ],
    []
  );
  const lastLaneRef = useRef<number | null>(null);
  const idRef = useRef(0);

  const momentum = clampMomentum(marketMomentum);
  const mood = momentum > 70 ? "bullish" : momentum < -30 ? "bearish" : "neutral";

  // 根据不同情绪设置颜色（A股常见配色：红涨绿跌）
  const colorClass = mood === "bullish" ? "text-red-500" : mood === "bearish" ? "text-emerald-400" : "text-slate-400";

  const pool = useMemo(() => {
    return DANMAKU_POOL[mood];
  }, [mood]);

  // 尊重“减少动态效果”的系统设置
  useEffect(() => {
    if (typeof window === "undefined") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = () => setAllowMotion(!query.matches);
    query.addEventListener?.("change", handler);
    return () => query.removeEventListener?.("change", handler);
  }, []);

  useEffect(() => {
    if (!allowMotion) return;

    // 💡 动量越极端，弹幕刷新越快
    const spawnInterval = mood === "neutral" ? 900 : 550;

    const interval = setInterval(() => {
      setItems(prev => {
        if (prev.length >= maxItems) return prev;

        // 随机选择一条轨道，尽量避开上一条
        let laneIndex = Math.floor(Math.random() * lanes.length);
        if (laneIndex === lastLaneRef.current) {
          laneIndex = (laneIndex + 1) % lanes.length;
        }
        lastLaneRef.current = laneIndex;

        const speedClass = pickRandom(speedClasses);

        const nextItem: DanmakuItem = {
          id: idRef.current++,
          text: pickRandom(pool),
          colorClass,
          laneClass: lanes[laneIndex],
          speedClass
        };

        return [...prev, nextItem];
      });
    }, spawnInterval);

    return () => clearInterval(interval);
  }, [allowMotion, colorClass, lanes, maxItems, mood, pool, speedClasses]);

  if (!allowMotion) return null;

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {items.map(item => (
        <span
          key={item.id}
          className={`absolute left-full whitespace-nowrap text-xs md:text-sm font-semibold drop-shadow will-change-transform danmaku-item ${item.colorClass} ${item.laneClass} ${item.speedClass} rounded-full border border-white/10 bg-black/40 px-3 py-1 shadow-[0_0_18px_rgba(0,0,0,0.35)] backdrop-blur-sm`}
          onAnimationEnd={() =>
            setItems(prev => prev.filter(existing => existing.id !== item.id))
          }
        >
          {item.text}
        </span>
      ))}

      <style jsx>{`
        .danmaku-item {
          animation-name: stock-danmaku-move;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }

        .danmaku-speed-8 {
          animation-duration: 8s;
        }

        .danmaku-speed-9 {
          animation-duration: 9s;
        }

        .danmaku-speed-10 {
          animation-duration: 10s;
        }

        .danmaku-speed-11 {
          animation-duration: 11s;
        }

        .danmaku-speed-12 {
          animation-duration: 12s;
        }

        .danmaku-speed-13 {
          animation-duration: 13s;
        }

        .danmaku-speed-14 {
          animation-duration: 14s;
        }

        @keyframes stock-danmaku-move {
          0% {
            transform: translateX(0);
            opacity: 0.95;
          }
          100% {
            transform: translateX(-120vw);
            opacity: 0.4;
          }
        }
      `}</style>
    </div>
  );
}
