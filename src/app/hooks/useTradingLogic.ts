import { useCallback, useMemo, useState } from 'react';

export default function useTradingLogic(initialCapital = 100000) {
	const [cash, setCash] = useState<number>(initialCapital);
	const [positionSize, setPositionSize] = useState<number>(0);
	const [entryPrice, setEntryPrice] = useState<number | null>(null);
	const [currentPrice, setCurrentPrice] = useState<number>(0);

	const updatePrice = useCallback((price: number) => {
		setCurrentPrice(price);
	}, []);

	// Calculate weighted average entry price
	const calculateNewEntryPrice = (
		currentPos: number,
		currentEntry: number | null,
		addedQty: number,
		price: number
	) => {
		if (currentPos === 0 || currentEntry === null) return price;
		const totalValue = Math.abs(currentPos) * currentEntry + addedQty * price;
		const totalQty = Math.abs(currentPos) + addedQty;
		return totalValue / totalQty;
	};

	const handleBuy = useCallback(
		(percentage: number) => {
			if (currentPrice <= 0) return;

			// Scenario 1: Short Position -> Cover (Buy to close)
			if (positionSize < 0) {
				const qtyToCover = Math.abs(positionSize) * percentage;
				if (qtyToCover <= 0) return;

				// Calculate cash return:
				// We locked 'EntryPrice' worth of cash per share.
				// Profit/Loss per share = EntryPrice - CurrentPrice
				// Cash Returned = Locked + Profit = Entry + (Entry - Current) = 2*Entry - Current
				// Wait, this assumes 100% cash collateral.
				// Let's verify:
				// Open Short @ 100. Cash -100.
				// Close @ 90. Profit 10. Cash should be +110 (Original 100 + 10 Profit).
				// Formula: (2 * 100 - 90) = 110. Correct.
				// Close @ 110. Loss 10. Cash should be +90 (Original 100 - 10 Loss).
				// Formula: (2 * 100 - 110) = 90. Correct.
				
				if (entryPrice !== null) {
					const cashReturned = (2 * entryPrice - currentPrice) * qtyToCover;
					setCash((prev) => prev + cashReturned);
				}

				setPositionSize((prev) => {
					const newPos = prev + qtyToCover;
					// Snap to 0 if very close
					return Math.abs(newPos) < 0.0001 ? 0 : newPos;
				});

				// If fully closed, reset entry price
				if (Math.abs(positionSize + qtyToCover) < 0.0001) {
					setEntryPrice(null);
				}
			}
			// Scenario 2: Long or Flat -> Buy (Open Long)
			else {
				const amountToSpend = cash * percentage;
				const qtyToBuy = amountToSpend / currentPrice;
				if (qtyToBuy <= 0) return;

				setCash((prev) => prev - amountToSpend);
				
				const newEntry = calculateNewEntryPrice(positionSize, entryPrice, qtyToBuy, currentPrice);
				setEntryPrice(newEntry);
				
				setPositionSize((prev) => prev + qtyToBuy);
			}
		},
		[cash, currentPrice, positionSize, entryPrice]
	);

	const handleSell = useCallback(
		(percentage: number) => {
			if (currentPrice <= 0) return;

			// Scenario 1: Long Position -> Sell (Close Long)
			if (positionSize > 0) {
				const qtyToSell = positionSize * percentage;
				if (qtyToSell <= 0) return;

				const proceeds = qtyToSell * currentPrice;
				setCash((prev) => prev + proceeds);

				setPositionSize((prev) => {
					const newPos = prev - qtyToSell;
					return Math.abs(newPos) < 0.0001 ? 0 : newPos;
				});

				if (Math.abs(positionSize - qtyToSell) < 0.0001) {
					setEntryPrice(null);
				}
			}
			// Scenario 2: Short or Flat -> Short (Open Short)
			else {
				// We use Cash as collateral. "Short 50%" means use 50% of Cash to secure short.
				const amountToLock = cash * percentage;
				const qtyToShort = amountToLock / currentPrice;
				if (qtyToShort <= 0) return;

				setCash((prev) => prev - amountToLock);

				// When shorting, position becomes more negative
				// Use absolute values for weighted average calculation
				const newEntry = calculateNewEntryPrice(positionSize, entryPrice, qtyToShort, currentPrice);
				setEntryPrice(newEntry);

				setPositionSize((prev) => prev - qtyToShort);
			}
		},
		[cash, currentPrice, positionSize, entryPrice]
	);

	const plPercent = useMemo(() => {
		if (!entryPrice || entryPrice <= 0 || positionSize === 0) return null;
		
		if (positionSize > 0) {
			return ((currentPrice - entryPrice) / entryPrice) * 100;
		} else {
			// Short position: (Entry - Current) / Entry
			return ((entryPrice - currentPrice) / entryPrice) * 100;
		}
	}, [currentPrice, entryPrice, positionSize]);

	// 💎 扣除现金（用于购买情报）
	const deductCash = useCallback((amount: number) => {
		setCash((prev) => Math.max(0, prev - amount));
	}, []);

	return {
		cash,
		positionSize,
		entryPrice,
		currentPrice,
		plPercent,
		handleBuy,
		handleSell,
		updatePrice,
		deductCash,
	};
}
