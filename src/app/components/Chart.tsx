"use client";

import React, { useEffect, useRef, useMemo } from 'react';
import { 
    createChart, 
    CrosshairMode, 
    IChartApi, 
    CandlestickData, 
    Time,
    CandlestickSeries,
    CandlestickSeriesOptions,
    DeepPartial,
    UTCTimestamp,
    SeriesMarker,
    createSeriesMarkers,
    ISeriesApi,
    SeriesType,
    LineSeries,
    HistogramSeries,
    LineData,
    LogicalRange
} from 'lightweight-charts';

// K线数据类型
interface CandleItem { 
    time: number; 
    open: number; 
    high: number; 
    low: number; 
    close: number;
    volume?: number;
}

// 交易标记数据结构
export interface TradeMarker {
    time: number;
    position: 'aboveBar' | 'belowBar';
    action: 'BUY' | 'SELL';
    percentage: number;
    price: number;
}

// 指标配置接口
export interface IndicatorConfig {
    showMA?: boolean;
    maPeriod?: number;
    showVolume?: boolean;
}

interface ChartProps {
    data: CandleItem[];
    markers?: TradeMarker[];
    indicators?: IndicatorConfig;
}

// 计算 MA
function calculateMA(data: CandleItem[], period: number): LineData<Time>[] {
    if (!data || data.length < period) return [];
    
    const result: LineData<Time>[] = [];
    for (let i = period - 1; i < data.length; i++) {
        let sum = 0;
        for (let j = 0; j < period; j++) {
            sum += data[i - j].close;
        }
        result.push({
            time: data[i].time as UTCTimestamp,
            value: sum / period
        });
    }
    return result;
}

export default function Chart({ data, markers, indicators }: ChartProps) {
    const chartContainerRef = useRef<HTMLDivElement | null>(null);
    const volumeChartContainerRef = useRef<HTMLDivElement | null>(null);
    
    // 使用 ref 存储图表实例
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<SeriesType> | null>(null);
    const maSeriesRef = useRef<ISeriesApi<SeriesType> | null>(null);
    const volumeChartRef = useRef<IChartApi | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<SeriesType> | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const markersPluginRef = useRef<any>(null);
    const lastMarkersKeyRef = useRef<string>('');
    // 防止同步循环的标志
    const isSyncingRef = useRef(false);

    const config = useMemo(() => ({
        showMA: indicators?.showMA ?? true,
        maPeriod: indicators?.maPeriod ?? 5,
        showVolume: indicators?.showVolume ?? true,
    }), [indicators?.showMA, indicators?.maPeriod, indicators?.showVolume]);

    const maData = useMemo(() => {
        if (!data || data.length === 0 || !config.showMA) return [];
        return calculateMA(data, config.maPeriod);
    }, [data, config.showMA, config.maPeriod]);

    // 初始化图表
    useEffect(() => {
        if (!chartContainerRef.current) return;

        chartContainerRef.current.innerHTML = '';

        // 创建K线图
        const chart = createChart(chartContainerRef.current, {
            layout: { 
                background: { color: 'transparent' }, 
                textColor: '#d1d5db',
                fontSize: 12,
                fontFamily: "'Microsoft YaHei', 'PingFang SC', sans-serif"
            },
            grid: { vertLines: { color: 'rgba(255,255,255,0.03)' }, horzLines: { color: 'rgba(255,255,255,0.03)' } },
            rightPriceScale: { borderVisible: false },
            timeScale: { borderVisible: false },
            crosshair: { mode: CrosshairMode.Normal },
        });

        chartRef.current = chart;

        const options: DeepPartial<CandlestickSeriesOptions> = {
            upColor: '#ff3366',
            borderUpColor: '#ff3366',
            wickUpColor: '#ff3366',
            downColor: '#00ff88',
            borderDownColor: '#00ff88',
            wickDownColor: '#00ff88',
        };

        const series = chart.addSeries(CandlestickSeries, options);
        seriesRef.current = series;
        
        if (config.showMA) {
            const maSeries = chart.addSeries(LineSeries, {
                color: '#FFD700',
                lineWidth: 1,
                priceLineVisible: false,
                lastValueVisible: false,
                crosshairMarkerVisible: false,
            });
            maSeriesRef.current = maSeries;
        }

        const handleResize = () => {
            chart.applyOptions({ 
                width: chartContainerRef.current?.clientWidth || 0, 
                height: chartContainerRef.current?.clientHeight || 0 
            });
        };
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
            chartRef.current = null;
            seriesRef.current = null;
            maSeriesRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 初始化成交量图并设置同步
    useEffect(() => {
        if (!config.showVolume || !volumeChartContainerRef.current) return;

        volumeChartContainerRef.current.innerHTML = '';
        
        const volumeChart = createChart(volumeChartContainerRef.current, {
            layout: { 
                background: { color: 'transparent' }, 
                textColor: '#d1d5db',
                fontSize: 10,
            },
            grid: { vertLines: { color: 'rgba(255,255,255,0.03)' }, horzLines: { color: 'rgba(255,255,255,0.03)' } },
            rightPriceScale: { borderVisible: false },
            timeScale: { borderVisible: false },
        });
        
        volumeChartRef.current = volumeChart;
        
        const volumeSeries = volumeChart.addSeries(HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceLineVisible: false,
            lastValueVisible: false,
        });
        volumeSeriesRef.current = volumeSeries;
        
        // 同步函数：使用 LogicalRange 同步
        const syncLogicalRange = (source: IChartApi, target: IChartApi) => {
            if (isSyncingRef.current) return;
            isSyncingRef.current = true;
            
            try {
                const logicalRange = source.timeScale().getVisibleLogicalRange();
                if (logicalRange) {
                    target.timeScale().setVisibleLogicalRange(logicalRange as LogicalRange);
                }
            } catch (e) {
                console.warn('同步失败:', e);
            }
            
            requestAnimationFrame(() => {
                isSyncingRef.current = false;
            });
        };
        
        // 监听K线图时间轴变化
        chartRef.current?.timeScale().subscribeVisibleLogicalRangeChange(() => {
            if (chartRef.current && volumeChartRef.current) {
                syncLogicalRange(chartRef.current, volumeChartRef.current);
            }
        });
        
        // 监听成交量图时间轴变化
        volumeChart.timeScale().subscribeVisibleLogicalRangeChange(() => {
            if (chartRef.current && volumeChartRef.current) {
                syncLogicalRange(volumeChartRef.current, chartRef.current);
            }
        });
        
        const handleResize = () => {
            volumeChart.applyOptions({ 
                width: volumeChartContainerRef.current?.clientWidth || 0, 
                height: volumeChartContainerRef.current?.clientHeight || 0 
            });
        };
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            volumeChart.remove();
            volumeChartRef.current = null;
            volumeSeriesRef.current = null;
        };
    }, [config.showVolume]);

    // 更新 K 线数据
    useEffect(() => {
        if (seriesRef.current && data.length > 0) {
            const normalizedData = data.map(d => ({
                time: d.time as UTCTimestamp,
                open: d.open,
                high: d.high,
                low: d.low,
                close: d.close,
            }));
            seriesRef.current.setData(normalizedData);
        }
    }, [data]);

    // 更新 MA 数据
    useEffect(() => {
        if (maSeriesRef.current && maData.length > 0) {
            maSeriesRef.current.setData(maData);
        }
    }, [maData]);

    // 更新成交量数据
    useEffect(() => {
        if (volumeSeriesRef.current && data.length > 0) {
            const volumeData = data
                .filter(d => d.volume !== undefined && d.volume! > 0)
                .map(d => ({
                    time: d.time as UTCTimestamp,
                    value: d.volume!,
                    color: d.close >= d.open ? 'rgba(255, 51, 102, 0.6)' : 'rgba(0, 255, 136, 0.6)'
                }));
            volumeSeriesRef.current.setData(volumeData);
        }
    }, [data]);

    // 设置交易标记
    useEffect(() => {
        if (!seriesRef.current) return;

        if (!markers || markers.length === 0) {
            if (markersPluginRef.current) {
                try {
                    markersPluginRef.current.setMarkers([]);
                } catch (e) {}
            }
            lastMarkersKeyRef.current = '';
            return;
        }

        const markersKey = markers.map(m => `${m.time}-${m.action}-${m.percentage}`).sort().join('|');
        
        if (markersKey === lastMarkersKeyRef.current && markersPluginRef.current) {
            return;
        }

        try {
            const seriesMarkers: SeriesMarker<Time>[] = markers.map(m => ({
                time: m.time as UTCTimestamp,
                position: m.action === 'BUY' ? 'belowBar' as const : 'aboveBar' as const,
                color: m.action === 'BUY' ? '#ff3366' : '#00ff88',
                shape: 'circle' as const,
                size: 1,
                text: m.action === 'BUY'
                    ? `↑ 买入${Math.round(m.percentage * 100)}% ↑`
                    : `↓ 卖出${Math.round(m.percentage * 100)}% ↓`
            }));

            if (!markersPluginRef.current) {
                markersPluginRef.current = createSeriesMarkers(seriesRef.current, seriesMarkers, { autoScale: true });
            } else {
                markersPluginRef.current.setMarkers(seriesMarkers);
            }
            lastMarkersKeyRef.current = markersKey;
        } catch (error) {
            console.error("设置标记失败:", error);
        }
    }, [markers]);

    return (
        <div className="flex flex-col w-full h-full">
            {/* K线图区域 */}
            <div className="relative flex-1">
                {config.showMA && (
                    <div className="absolute top-2 left-2 z-10 flex gap-2 text-xs">
                        <span className="flex items-center gap-1">
                            <span className="w-3 h-0.5 bg-yellow-400"></span>
                            <span className="text-yellow-400">MA{config.maPeriod}</span>
                        </span>
                    </div>
                )}
                <div ref={chartContainerRef} className="w-full h-full min-h-[350px]" />
            </div>
            
            {/* 成交量图区域 */}
            {config.showVolume && (
                <div className="relative" style={{ height: '80px' }}>
                    <div className="absolute top-1 left-2 z-10 text-xs text-gray-500">成交量</div>
                    <div ref={volumeChartContainerRef} className="w-full h-full" />
                </div>
            )}
        </div>
    );
}
