import { useState, useEffect } from 'react';

export default function useConsolePanel(breakpoint) {
	const [compact, setCompact] = useState(() => window.matchMedia(breakpoint).matches);
	const [collapsed, setCollapsed] = useState(false);
	const [drawer, setDrawer] = useState(false);
	useEffect(() => {
		const media = window.matchMedia(breakpoint);
		function update() {
			setCompact(media.matches);
			setDrawer(false);
		}
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	}, [breakpoint]);
	return {
		compact,
		visible: compact ? drawer : !collapsed,
		open: () => (compact ? setDrawer(true) : setCollapsed(false)),
		close: () => (compact ? setDrawer(false) : setCollapsed(true)),
		dismiss: () => setDrawer(false),
	};
}
