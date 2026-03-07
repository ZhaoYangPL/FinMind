// // 
// "use client";

// import React, { useEffect, useRef } from 'react';
// import { 
//     createChart, 
//     CrosshairMode, 
//     IChartApi, 
//     ISeriesApi, 
//     CandlestickData, 
//     Time,
//     // 💡 引入这几个核心组件
//     CandlestickSeries,
//     CandlestickSeriesOptions,
//     DeepPartial,
//     UTCTimestamp // 💡 引入时间戳类型
// } from 'lightweight-charts';

// // 💡 定义严格的接口，取代 any
// interface CandleItem { 
//     time: number; 
//     open: number; 
//     high: number; 
//     low: number; 
//     close: number 
// }

// export default function Chart({ data }: { data: CandleItem[] }) {
//     const chartContainerRef = useRef<HTMLDivElement | null>(null);
//     const chartInstanceRef = useRef<IChartApi | null>(null);
//     const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
//     // 💡 标准化函数：明确返回类型，消除 any
//     const normalize = (d: CandleItem): CandlestickData<Time> => ({
//         time: d.time as UTCTimestamp,
//         open: d.open,
//         high: d.high,
//         low: d.low,
//         close: d.close,
//     });
//     useEffect(() => {
//         if (!chartContainerRef.current) return;

//         // 1. 彻底清理容器
//         chartContainerRef.current.innerHTML = '';

//         // 2. 创建图表
//         const chart = createChart(chartContainerRef.current, {
//             layout: { background: { color: 'transparent' }, textColor: '#d1d5db' },
//             grid: { vertLines: { color: 'rgba(255,255,255,0.03)' }, horzLines: { color: 'rgba(255,255,255,0.03)' } },
//             rightPriceScale: { borderVisible: false },
//             timeScale: { borderVisible: false },
//             crosshair: { mode: CrosshairMode.Normal },
//         });

//         chartInstanceRef.current = chart;

//         // 💡 核心修复：使用 v4 推荐的 addSeries 方法，避开 addCandlestickSeries
//         const options: DeepPartial<CandlestickSeriesOptions> = {
//             upColor: '#00ff88',
//             downColor: '#ff3366',
//             // borderVisible: false,
//             // wickUpColor: '#00ff88',
//             // wickDownColor: '#ff3366',
//         };

//         try {
//             // 这种方式在 TypeScript 和 运行时都极其稳健
//             const series = chart.addSeries(CandlestickSeries, options);
//             seriesRef.current = series;

//             if (data && data.length > 0) {
//                 const formattedData = data.map(d => ({
//                     time: (typeof d.time === 'number' ? d.time : d.time) as Time,
//                     open: d.open,
//                     high: d.high,
//                     low: d.low,
//                     close: d.close,
//                 }));
//                 series.setData(formattedData);
//             }
//         } catch (error) {
//             console.error("图表初始化失败，请检查控制台输出的 chart 对象：", chart);
//             console.error(error);
//         }

//         const handleResize = () => {
//             if (chartContainerRef.current && chartInstanceRef.current) {
//                 chartInstanceRef.current.applyOptions({ 
//                     width: chartContainerRef.current.clientWidth, 
//                     height: chartContainerRef.current.clientHeight 
//                 });
//             }
//         };
//         window.addEventListener('resize', handleResize);

//         return () => {
//             window.removeEventListener('resize', handleResize);
//             chart.remove();
//         };
//     }, []);

//     // 监听数据更新
//     useEffect(() => {
//         if (seriesRef.current && data.length > 0) {
//             const formattedData = data.map(d => ({
//                 time: (typeof d.time === 'number' ? d.time : d.time) as Time,
//                 open: d.open,
//                 high: d.high,
//                 low: d.low,
//                 close: d.close,
//             }));
//             seriesRef.current.setData(formattedData);
//         }
//     }, [data]);

//     return <div ref={chartContainerRef} className="w-full h-full min-h-[500px]" />;
// }
"use client";

import React, { useEffect, useRef } from 'react';
import { 
    createChart, 
    CrosshairMode, 
    IChartApi, 
    ISeriesApi, 
    CandlestickData, 
    Time,
    CandlestickSeries, // 💡 v4 标准工厂组件
    CandlestickSeriesOptions,
    DeepPartial,
    UTCTimestamp 
} from 'lightweight-charts';

// 💡 修正类型契约：time 必须为 number (Unix 时间戳)
interface CandleItem { 
    time: number; 
    open: number; 
    high: number; 
    low: number; 
    close: number 
}

export interface TradeMarker {
    time: number;
    position: 'aboveBar' | 'belowBar';
    action: 'BUY' | 'SELL';
    percentage: number;
    price: number;
}

export default function Chart({ data, markers = [] }: { data: CandleItem[]; markers?: TradeMarker[] }) {
    const chartContainerRef = useRef<HTMLDivElement | null>(null);
    const chartInstanceRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

    // 💡 修正 1：移除所有 any，使用严格的类型断言
    const normalize = (d: CandleItem): CandlestickData<Time> => ({
        time: d.time as UTCTimestamp,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
    });

    useEffect(() => {
        if (!chartContainerRef.current) return;

        // 1. 彻底清理容器，防止热更新导致的重复 DOM
        chartContainerRef.current.innerHTML = '';

        // 2. 创建图表
        const chart = createChart(chartContainerRef.current, {
            layout: { background: { color: 'transparent' }, textColor: '#d1d5db' },
            grid: { vertLines: { color: 'rgba(255,255,255,0.03)' }, horzLines: { color: 'rgba(255,255,255,0.03)' } },
            rightPriceScale: { borderVisible: false },
            timeScale: { borderVisible: false },
            crosshair: { mode: CrosshairMode.Normal },
        });

        chartInstanceRef.current = chart;

        const options: DeepPartial<CandlestickSeriesOptions> = {
            // 阳线（上涨）：全部红色
            upColor: '#ff3366',        // 实体颜色
            borderUpColor: '#ff3366',  // 边框颜色
            wickUpColor: '#ff3366',    // 影线颜色
            // 阴线（下跌）：全部绿色
            downColor: '#00ff88',        // 实体颜色
            borderDownColor: '#00ff88',  // 边框颜色
            wickDownColor: '#00ff88',    // 影线颜色
        };

        try {
            // 💡 修正 2：使用 v4 推荐的 addSeries 方法，彻底解决“is not a function”报错
            const series = chart.addSeries(CandlestickSeries, options);
            seriesRef.current = series;

            if (data && data.length > 0) {
                // 💡 修正 3：确保初始数据通过 normalize 转换
                series.setData(data.map(normalize));
            }
        } catch (error) {
            console.error("图表初始化失败:", error);
        }

        const handleResize = () => {
            if (chartContainerRef.current && chartInstanceRef.current) {
                chartInstanceRef.current.applyOptions({ 
                    width: chartContainerRef.current.clientWidth, 
                    height: chartContainerRef.current.clientHeight 
                });
            }
        };
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); 

    useEffect(() => {
        if (seriesRef.current && data.length > 0) {
            // 💡 修正 4：数据更新时也保持类型严谨
            seriesRef.current.setData(data.map(normalize));
        }
    }, [data]);

    useEffect(() => {
        if (!seriesRef.current) return;
        const seriesWithMarkers = seriesRef.current as unknown as {
            setMarkers?: (items: Array<{ time: UTCTimestamp; position: 'aboveBar' | 'belowBar'; color: string; shape: 'arrowUp' | 'arrowDown'; text: string }>) => void;
        };

        if (!seriesWithMarkers.setMarkers) return;

        if (!markers || markers.length === 0) {
            seriesWithMarkers.setMarkers([]);
            return;
        }

        seriesWithMarkers.setMarkers(
            markers.map((marker) => {
                const isBuy = marker.action === 'BUY';
                const label = isBuy ? '买入' : '卖出';
                return {
                    time: marker.time as UTCTimestamp,
                    position: marker.position,
                    color: isBuy ? '#ff3366' : '#00ff88',
                    shape: isBuy ? 'arrowUp' : 'arrowDown',
                    text: `${label} ${Math.round(marker.percentage * 100)}%`
                };
            })
        );
    }, [markers]);

    return <div ref={chartContainerRef} className="w-full h-full min-h-[500px]" />;
}