import React from 'react';

export default function TopDashboard({
	totalPL,
	entryPrice,
	currentPrice,
	cash,
	id,
}: {
	totalPL: number | null;
	entryPrice: number | null;
	currentPrice: number;
	cash: number;
	id?: string;
}) {
	const plColor = (totalPL ?? 0) >= 0 ? 'text-[#ff3366]' : 'text-[#00ff88]';
	return (
		<header id={id} className="w-full h-14 flex items-center gap-6 overflow-hidden border-b border-[#1f1f1f] px-4">
			<div className="w-full">
				<div className="ticker text-[14px] font-mono text-gray-200">
					<span className="mr-8">总盈亏：<span className={plColor}>{totalPL !== null ? `${totalPL.toFixed(2)} %` : '—'}</span></span>
					<span className="mr-8">持仓成本：<span className="text-gray-100">{entryPrice ? `¥${entryPrice.toFixed(2)}` : '—'}</span></span>
					<span className="mr-8">当前价：<span className="text-gray-100">¥{currentPrice.toFixed(2)}</span></span>
					<span className="mr-8">现金：<span className="text-gray-100">¥{cash.toFixed(2)}</span></span>
					<span className="mr-8">标的：<span className="text-yellow-400 font-bold">沪深300指数</span></span>
				</div>
			</div>
		</header>
	);
}
