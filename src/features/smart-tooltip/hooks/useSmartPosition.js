import { useLayoutEffect, useRef } from 'react';

export function useSmartPosition({ anchor, keyboard }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		const card = ref.current;
		const place = () => {
			const r = anchor.getBoundingClientRect();
			if (window.matchMedia('(max-width: 720px)').matches) {
				if (r.bottom > card.getBoundingClientRect().top - 12) {
					anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
				}
				return;
			}
			const center = r.left + r.width / 2;
			const left = Math.max(10, Math.min(innerWidth - card.offsetWidth - 10, center - card.offsetWidth * 0.27));
			const h = card.offsetHeight;
			const above = r.top >= h + 26;
			const top = above ? r.top - h - 14 : r.bottom + 14;
			card.style.left = left + 'px';
			card.style.top = Math.max(10, Math.min(innerHeight - h - 10, top)) + 'px';
			card.style.setProperty('--tip', Math.max(14, Math.min(card.offsetWidth - 24, center - left - 6)) + 'px');
			card.classList.toggle('above', above);
		};
		place();
		if (keyboard) card.querySelector('button')?.focus({ preventScroll: true });
		const observer = new ResizeObserver(place);
		observer.observe(card);
		window.addEventListener('resize', place);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', place);
		};
	}, [anchor, keyboard]);
	return ref;
}
