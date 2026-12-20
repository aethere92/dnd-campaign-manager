import { useState, useRef, useCallback, useEffect } from 'react';

export function useTooltipState() {
	const [activeTooltip, setActiveTooltip] = useState(null);
	const timer = useRef();
	const cancelClose = useCallback(() => clearTimeout(timer.current), []);
	useEffect(() => cancelClose, [cancelClose]);
	const dismiss = useCallback(() => {
		cancelClose();
		setActiveTooltip(null);
	}, [cancelClose]);
	const openTooltip = useCallback(
		(e, id, type, isPinned = false, events) => {
			cancelClose();
			const anchor = e.currentTarget;
			const pos = { anchor, keyboard: e.type === 'keydown' };
			const show = () =>
				setActiveTooltip((old) => (old?.isPinned && !isPinned ? old : { id, type, pos, isPinned, events }));
			if (e.type === 'mouseenter') timer.current = setTimeout(show, 130);
			else show();
		},
		[cancelClose]
	);
	const closeTooltip = useCallback(() => {
		cancelClose();
		timer.current = setTimeout(() => setActiveTooltip((old) => (old?.isPinned ? old : null)), 340);
	}, [cancelClose]);
	const pin = useCallback(
		(isPinned) => {
			cancelClose();
			setActiveTooltip((old) => old && { ...old, isPinned });
		},
		[cancelClose]
	);
	return { activeTooltip, openTooltip, closeTooltip, cancelClose, dismiss, pin };
}
