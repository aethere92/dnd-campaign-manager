import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Heart, Pin, Shield, Wind, X } from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { stripMarkdown } from '@/shared/utils/textUtils';
import { parseAttributes, getAttributeValue } from '@/domain/entity/utils/attributeParser';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { getEntityStyles } from '@/domain/entity/config/entityStyles';
import { TOOLTIP_PROFILES, DEFAULT_PROFILE } from '../config/tooltipProfiles';
import { useSmartPosition } from '../hooks/useSmartPosition';
import './tooltip.css';

import { readPassage } from '../sceneContext';
export function TooltipCard({ target, data, isLoading, dismiss, pin, onMouseEnter, onMouseLeave }) {
	const { type, id, pos, isPinned } = target;
	const ref = useSmartPosition(pos);
	const dialog = useRef(null);
	const routes = useCampaignRoutes();
	const { scene, earlier } = useMemo(
		() => readPassage(pos.anchor, target.events, data?.name),
		[pos.anchor, target.events, data?.name]
	);
	const Icon = getEntityConfig(type).icon;
	const profile = TOOLTIP_PROFILES[type] || DEFAULT_PROFILE;
	const attrs = parseAttributes(data?.attributes);
	const field = (key) => getAttributeValue(attrs, key);
	const image =
		resolveImageUrl({ portrait: field('portrait') }) ||
		resolveImageUrl(attrs, type === 'character' || type === 'npc' ? 'icon' : 'background', id) ||
		resolveImageUrl(attrs);
	const info = profile.subtitle.map((key) => {
		if (key === 'level_prefix') return field('level') && 'Lvl ' + field('level');
		if (key === 'session_number_prefixed') return field('session_number') && 'Session ' + field('session_number');
		return field(key);
	});
	const stats = profile.features.showHP && [
		[Heart, field(['hit points', 'hp']), 'HP'],
		[Shield, field(['armor class', 'ac']), 'AC'],
		[Wind, field(['movement', 'speed']), 'ft'],
	];
	const description =
		scene?.sentence ||
		stripMarkdown(data?.description || field('synopsis') || field('personality') || '', { collapseWhitespace: true });
	const close = () => {
		pos.anchor.focus({ preventScroll: true });
		dismiss();
	};
	return (
		<section
			ref={ref}
			className='entity-preview bg-card text-card-foreground'
			role='dialog'
			aria-label='Entry preview'
			onMouseEnter={onMouseEnter}
			onMouseLeave={onMouseLeave}
			onFocus={onMouseEnter}
			onBlur={onMouseLeave}>
			<div className='ep-panel'>
				<div className='ep-art'>
					<Icon size={42} />
					{image && <img key={image} alt='' src={image} onError={(e) => (e.currentTarget.hidden = true)} />}
				</div>
				<div className='ep-tools'>
					<button
						aria-label='Pin preview'
						aria-pressed={isPinned}
						title={isPinned ? 'Unpin' : 'Pin preview'}
						onClick={() => pin(!isPinned)}>
						<Pin size={16} />
					</button>
					<button aria-label='Close preview' onClick={close}>
						<X size={17} />
					</button>
				</div>
				<div className='ep-content'>
					<div className='ep-identity'>
						<div className={'ep-label ' + getEntityStyles(type).text}>
							<Icon size={14} />
							{type}
						</div>
						<h3 className='font-serif'>{data?.name || pos.anchor.textContent}</h3>
						<div className='text-muted-foreground text-xs'>
							{[...info, ...profile.tags.map(field)].filter(Boolean).join(' · ')}
						</div>
						{stats && (
							<div className='ep-stats'>
								{stats.map(
									([Symbol, value, unit]) =>
										value && (
											<span key={unit}>
												<Symbol size={15} />
												{value}
												{String(value).match(/[a-z]/i) ? '' : ' ' + unit}
											</span>
										)
								)}
							</div>
						)}
					</div>
					{description ? (
						<>
							<div className='ep-rule'>{scene ? scene.title || 'Story so far' : 'Overview'}</div>
							<p>{description}</p>
						</>
					) : (
						isLoading && <p>Loading…</p>
					)}
					<div className='ep-links'>
						{earlier && (
							<button
								onClick={() => {
									pin(true);
									dialog.current.showModal();
								}}>
								<BookOpen size={15} />
								Earlier passage
							</button>
						)}
						<Link to={routes.wikiEntity(type, id)} onClick={dismiss}>
							Open entry <ArrowRight size={15} />
						</Link>
					</div>
				</div>
			</div>
			{earlier && (
				<dialog className='ep-reader bg-card text-card-foreground' ref={dialog} aria-label='Earlier passage'>
					<button aria-label='Back to preview' onClick={() => dialog.current.close()}>
						<X size={18} />
					</button>
					<div className='ep-label text-primary'>Earlier this session</div>
					<h3 className='font-serif'>{data?.name || pos.anchor.textContent}</h3>
					<div>{earlier}</div>
				</dialog>
			)}
		</section>
	);
}
