import React from 'react';

export default function TradeConsole({
	cash,
	positionSize,
	entryPrice,
	currentPrice,
	plPercent,
	onBuy,
	onSell,
}: {
	cash: number;
	positionSize: number;
	entryPrice: number | null;
	currentPrice: number;
	plPercent: number | null;
	onBuy: () => void;
	onSell: () => void;
}) {
	const plColor = (plPercent ?? 0) >= 0 ? 'text-[#00ff88]' : 'text-[#ff3366]';
	return (
		<div className="border border-[#1f1f1f] rounded-md p-4 flex flex-col gap-4">
			<div className="flex items-center justify-between">
				<div>
					<div className="text-sm text-gray-400">资金 / 持仓</div>
					<div className="mt-1 font-mono">
						<span className="mr-4">现金: ¥{cash.toFixed(2)}</span>
						<span>持仓量: {positionSize.toFixed(4)}</span>
					</div>
				</div>
				<div className="text-right">
					<div className="text-sm text-gray-400">当前价</div>
					<div className="text-lg font-bold">{currentPrice.toFixed(2)}</div>
				</div>
			</div>

			<div className="flex items-center gap-4">
				<button
					onClick={onBuy}
					aria-label="买入全仓"
					className="flex-1 bg-[#00ff88] text-black py-4 rounded-md flex items-center justify-center gap-2 shadow-md"
				>
					买入（全仓）
				</button>

				<button
					onClick={onSell}
					aria-label="卖出清仓"
					className="flex-1 bg-[#ff3366] text-white py-4 rounded-md flex items-center justify-center gap-2 shadow-md"
				>
					卖出（清仓）
				</button>
			</div>

			<div className="flex items-center justify-between">
				<div className="text-sm text-gray-400">入场价</div>
				<div className="font-mono">{entryPrice ? `¥${entryPrice.toFixed(2)}` : '—'}</div>
				<div className="text-sm text-gray-400">收益率</div>
				<div className={`font-mono ${plColor}`}>{plPercent !== null ? `${plPercent.toFixed(2)} %` : '—'}</div>
			</div>
		</div>
	);
}
