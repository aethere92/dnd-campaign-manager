import { useCampaign } from '@/features/campaign/CampaignContext';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { getTooltipData } from '@/domain/entity/api/entityService';
import { TooltipCard } from './components/TooltipCard';

export const TooltipContainer = ({ target, dismiss, ...handlers }) => {
	const { campaignId } = useCampaign();
	const wrapper = useRef(null);
	const location = useLocation();
	const id = target?.id,
		type = target?.type;
	const { data, isLoading } = useQuery({
		queryKey: ['tooltip', campaignId, id, type],
		queryFn: () => getTooltipData(campaignId, id, type),
		enabled: !!campaignId && !!id && /^[a-f0-9-]{36}$/i.test(id),
		staleTime: 300000,
		retry: false,
	});
	useEffect(() => {
		dismiss();
	}, [location, dismiss]);
	useEffect(() => {
		if (!target) return;
		const outside = (e) => {
			if (!wrapper.current?.contains(e.target) && !target.pos.anchor.contains(e.target)) dismiss();
		};
		const scroll = (e) => {
			if (!target.isPinned && !wrapper.current?.contains(e.target)) dismiss();
		};
		const escape = (e) => {
			if (e.key === 'Escape' && !wrapper.current?.querySelector('dialog[open]')) {
				if (wrapper.current?.contains(document.activeElement)) target.pos.anchor.focus({ preventScroll: true });
				dismiss();
			}
		};
		document.addEventListener('keydown', escape);
		document.addEventListener('pointerdown', outside, true);
		document.addEventListener('scroll', scroll, true);
		return () => {
			document.removeEventListener('keydown', escape);
			document.removeEventListener('pointerdown', outside, true);
			document.removeEventListener('scroll', scroll, true);
		};
	}, [target, dismiss]);
	if (!target) return null;
	return createPortal(
		<div ref={wrapper} style={{ display: 'contents' }}>
			<TooltipCard key={id} target={target} data={data} isLoading={isLoading} dismiss={dismiss} {...handlers} />
		</div>,
		document.body
	);
};
