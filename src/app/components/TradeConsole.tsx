import React from 'react';

export default function TradeConsole({
	cash,
	positionSize,
	entryPrice,
	currentPrice,
	plPercent,
	onBuy,
	onSell,
	id,
}: {
	cash: number;
	positionSize: number;
	entryPrice: number | null;
	currentPrice: number;
	plPercent: number | null;
	onBuy: (percentage: number) => void;
	onSell: (percentage: number) => void;
	id?: string;
}) {
	const plColor = (plPercent ?? 0) >= 0 ? 'text-[#ff3366]' : 'text-[#00ff88]';
	
	// Determine button labels based on position
	const isShort = positionSize < 0;
	const isLong = positionSize > 0;
	
	const buyLabel = isShort ? "平空" : "买入";
	const sellLabel = isLong ? "卖出" : "做空";

	return (
		<div id={id} className="border border-[#1f1f1f] rounded-md p-3 flex flex-col gap-3 bg-[#0d0d0d]">
			<div className="flex items-center justify-between">
				<div>
					<div className="text-xs text-gray-400">资金 / 持仓</div>
					<div className="mt-0.5 font-mono text-sm">
						<span className="mr-3">现金: ¥{cash.toFixed(2)}</span>
						<span>持仓量: {positionSize.toFixed(4)}</span>
					</div>
				</div>
				<div className="text-right">
					<div className="text-xs text-gray-400">当前价格</div>
					<div className="text-lg font-bold">{currentPrice.toFixed(2)}</div>
				</div>
			</div>

			<div className="grid grid-cols-2 gap-3">
				{/* Buy / Cover Column */}
				<div className="flex flex-col gap-1.5">
					<div className="text-[10px] text-gray-500 font-bold uppercase text-center">{buyLabel}</div>
					<div className="grid grid-cols-3 gap-1.5">
						{[0.25, 0.5, 1].map((pct) => (
							<button
								key={`buy-${pct}`}
								onClick={() => onBuy(pct)}
								className="bg-[#ff3366]/10 hover:bg-[#ff3366]/20 text-[#ff3366] py-1.5 rounded border border-[#ff3366]/30 transition-all text-xs font-mono"
							>
								{pct * 100}%
							</button>
						))}
					</div>
				</div>

				{/* Sell / Short Column */}
				<div className="flex flex-col gap-1.5">
					<div className="text-[10px] text-gray-500 font-bold uppercase text-center">{sellLabel}</div>
					<div className="grid grid-cols-3 gap-1.5">
						{[0.25, 0.5, 1].map((pct) => (
							<button
								key={`sell-${pct}`}
								onClick={() => onSell(pct)}
								className="bg-[#00ff88]/10 hover:bg-[#00ff88]/20 text-[#00ff88] py-1.5 rounded border border-[#00ff88]/30 transition-all text-xs font-mono"
							>
								{pct * 100}%
							</button>
						))}
					</div>
				</div>
			</div>

			<div className="flex items-center justify-between pt-2 border-t border-[#1f1f1f]">
				<div className="text-xs text-gray-400">持仓成本</div>
				<div className="font-mono text-sm">{entryPrice ? `¥${entryPrice.toFixed(2)}` : '—'}</div>
				<div className="text-xs text-gray-400">持仓盈亏</div>
				<div className={`font-mono text-sm ${plColor}`}>{plPercent !== null ? `${plPercent.toFixed(2)} %` : '—'}</div>
			</div>
		</div>
	);
}
