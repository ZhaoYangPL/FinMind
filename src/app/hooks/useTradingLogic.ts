import { useCallback, useMemo, useState } from 'react';

export default function useTradingLogic(initialCapital = 100000) {
	const [cash, setCash] = useState<number>(initialCapital);
	const [positionSize, setPositionSize] = useState<number>(0);
	const [entryPrice, setEntryPrice] = useState<number | null>(null);
	const [currentPrice, setCurrentPrice] = useState<number>(0);

	const buyAll = useCallback(() => {
		if (currentPrice <= 0) return;
		const qty = cash / currentPrice;
		if (qty <= 0) return;
		setPositionSize(qty);
		setEntryPrice(currentPrice);
		setCash(0);
	}, [cash, currentPrice]);

	const sellAll = useCallback(() => {
		if (positionSize <= 0) return;
		const proceeds = positionSize * currentPrice;
		setCash(proceeds);
		setPositionSize(0);
		setEntryPrice(null);
	}, [positionSize, currentPrice]);

	const updatePrice = useCallback((price: number) => {
		setCurrentPrice(price);
	}, []);

	const plPercent = useMemo(() => {
		if (!entryPrice || entryPrice <= 0) return null;
		return ((currentPrice - entryPrice) / entryPrice) * 100;
	}, [currentPrice, entryPrice]);

	return {
		cash,
		positionSize,
		entryPrice,
		currentPrice,
		plPercent,
		buyAll,
		sellAll,
		updatePrice,
	};
}
