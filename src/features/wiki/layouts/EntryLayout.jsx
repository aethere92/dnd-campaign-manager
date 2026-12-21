import { lazy, Suspense } from 'react';
import { SessionEvents } from '@/features/smart-tooltip/sceneContext';
import { DmEditLink } from '@/shared/components/ui/DmAccess';
import { useRef, useState, useLayoutEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
	BookOpen,
	Calendar,
	ChevronLeft,
	ChevronRight,
	Heart,
	History,
	List,
	Maximize2,
	Network,
	Shield,
	User,
	Wind,
	X,
	ScrollText,
	ArrowRight,
	Users,
} from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getAttributeValue } from '@/domain/entity/utils/attributeParser';
import { PriorityIcon } from '@/features/wiki/components/navigation/sidebar/PriorityIcon';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { formatDate, stripMarkdown } from '@/shared/utils/textUtils';
import { extractHeaders } from '@/shared/utils/markdownUtils';
import { getTimeline } from '@/features/timeline/api/timelineService';
import { EntityBody, EntityHistory } from '@/features/wiki/components/EntityBody';
import { EntitySidebar } from '@/features/wiki/components/EntitySidebar';
import { CharacterSidebar } from '@/features/wiki/components/character/CharacterSidebar';
import { RelationshipNetwork } from '@/features/wiki/components/character/RelationshipNetwork';
import { SessionMentions } from '@/features/wiki/components/SessionMentions';

import Breadcrumbs from '@/shared/components/ui/Breadcrumbs';
import { useEntityFetching } from '@/features/wiki/hooks/useEntityFetching';
import { getStatusInfo } from '@/domain/entity/utils/statusUtils';
import './entry.css';
const EntityLocalGraph = lazy(() =>
	import('@/features/wiki/components/EntityLocalGraph').then((module) => ({ default: module.EntityLocalGraph }))
);

function EntryAside({ tabs, className, children }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		const aside = ref.current;
		const bar = tabs.current;
		const scroller = bar.closest('[data-wiki-scroll]');
		const update = () => {
			// Tall panels scroll with the article until their bottom edge is in view.
			const gap = 20;
			const top = Math.min(bar.offsetHeight + gap, scroller.clientHeight - aside.offsetHeight - gap);
			aside.style.setProperty('--ed-sticky-top', top + 'px');
		};
		const observer = new ResizeObserver(update);
		for (const element of [aside, bar, scroller]) observer.observe(element, { box: 'border-box' });
		update();
		return () => observer.disconnect();
	}, [tabs]);
	return (
		<aside ref={ref} className={className}>
			{children}
		</aside>
	);
}

const overviewTabs = [
	['profile', 'Overview', BookOpen],
	['network', 'Connections', Network],
	['events', 'Events', History],
];

const tabs = {
	character: [
		['bio', 'Overview', User],
		['network', 'Network', Network],
		['chronicle', 'Chronicle', History],
	],
	npc: [
		['profile', 'Profile', User],
		['network', 'Connections', Network],
		['events', 'Events', History],
	],
	session: [
		['narrative', 'Narrative', BookOpen],
		['mentions', 'Mentions', Users],
		['events', 'Timeline', History],
	],
};

// The standard entry types share a profile, with their own identifying details.
const subtitleFields = {
	npc: ['race', 'role', 'class'],
	character: ['race', 'class'],
	location: [
		['location type', 'type'],
		['region', 'parent location'],
	],
	quest: [['quest type', 'type']],
	faction: [['faction type', 'type'], 'alignment'],
	item: ['rarity', ['item type', 'item_type', 'type']],
	encounter: [['encounter type', 'type'], 'difficulty'],
};

function Cover({ vm, session }) {
	const routes = useCampaignRoutes();
	const { title, imageUrl, avatarUrl, type, status, priority, extraTags } = vm.header;
	const { icon: Icon, color, label } = getEntityConfig(type);
	const dialog = useRef(null);
	const isSession = type === 'session';
	const hero = type === 'character';
	const index = title.match(/^(\d+)\s*[-–]/)?.[1];
	const date = session?.session_date || vm.raw.attributes.session_date;
	const art = imageUrl || avatarUrl;
	const name = isSession ? title.replace(/^\d+\s*[-–]\s*/, '') : title;
	const attrs = vm.raw.attributes;
	const affinity = ['npc', 'faction'].includes(type) ? getAttributeValue(attrs, ['affinity', 'disposition']) : null;
	const facts = (subtitleFields[type] || [])
		.map((field) => getAttributeValue(attrs, field))
		.filter((value) => typeof value === 'string' && value.trim() && value.toLowerCase() !== label.toLowerCase());
	const description = [...new Set(facts)].join(' \u00b7 ');
	const tag = isSession ? 'Session ' + (index ?? '') : hero && attrs.level ? 'Level ' + attrs.level : label;
	return (
		<header className={'ed-cover ' + (imageUrl ? 'illustrated' : '')} style={{ '--tone': color }}>
			{imageUrl && <img className='ed-art' src={imageUrl} alt='' />}
			<div className='ed-trail'>
				<Breadcrumbs />
			</div>
			<div className='ed-tools'>
				<DmEditLink type={type} id={vm.raw.id} compact />
				{art && (
					<button onClick={() => dialog.current.showModal()} aria-label='View artwork'>
						<Maximize2 size={15} />
					</button>
				)}
			</div>
			<div className='ed-identity'>
				{!isSession && (!hero || !imageUrl) && (
					<div className='ed-portrait'>{avatarUrl ? <img alt='' src={avatarUrl} /> : <Icon size={34} />}</div>
				)}
				<div>
					<div className='ed-eyebrow'>
						<Icon size={14} />
						{tag}
						{status.hasStatus && (
							<span className={status.isDead ? 'dead' : 'ed-status'} data-status={status.label.toLowerCase()}>
								{status.label}
							</span>
						)}
						{priority && (
							<span className='ed-priority'>
								<PriorityIcon priority={priority} />
								{priority} priority
							</span>
						)}
						{affinity && (
							<span className='ed-affinity' data-affinity={String(affinity).toLowerCase()}>
								{affinity}
							</span>
						)}
						{extraTags?.map((tag) => (
							<span key={tag}>{tag}</span>
						))}
					</div>
					<h1>{name}</h1>
					{isSession ? (
						<div className='ed-date'>
							{date && (
								<time>
									<Calendar size={14} />
									{formatDate(date)}
								</time>
							)}
							{session?.arc_title && <span>{session.arc_title}</span>}
							<Link
								className='inline-flex items-center gap-2 min-h-10 px-3 rounded-lg border border-current/30 hover:underline'
								to={routes.book(vm.raw.id)}>
								<BookOpen size={16} /> Book mode
							</Link>
						</div>
					) : (
						description && <p>{description}</p>
					)}
				</div>
			</div>
			{hero && <Vitals a={attrs} />}
			{art && (
				<dialog
					ref={dialog}
					onClick={(e) => {
						if (e.target === dialog.current) dialog.current.close();
					}}>
					<button aria-label='Close artwork' onClick={() => dialog.current.close()}>
						<X size={20} />
					</button>
					<img src={art} alt={title} />
				</dialog>
			)}
		</header>
	);
}

function Vitals({ a }) {
	const stats = [
		[Heart, 'HP', a['hit points'] ?? a.hp, '#f88888'],
		[Shield, 'AC', a['armor class'] ?? a.ac, '#99c2ff'],
		[Wind, 'Speed', a.speed, '#74dfc2'],
	].filter((v) => v[2] != null);
	return stats.length ? (
		<div className='pc-vitals'>
			{stats.map(([Icon, label, value, color]) => (
				<div key={label}>
					<Icon size={16} color={color} />
					<span>{label}</span>
					<b>{value}</b>
				</div>
			))}
		</div>
	) : null;
}

function Abilities({ a }) {
	const scores = a['ability score'] || a.stats;
	if (!Array.isArray(scores) || !scores.length) return null;
	return (
		<div className='pc-abilities'>
			{scores.map((s, i) => {
				const [, name, score, mod] = String(s).match(/^(\w+)\s+(\d+)\s*(.*)$/) || [];
				return (
					<div key={i}>
						<span>{name}</span>
						<b>{mod?.replace(/[()]/g, '') || score || String(s)}</b>
						{mod && <small>{score}</small>}
					</div>
				);
			})}
		</div>
	);
}

function Contacts({ connections, open }) {
	const r = useCampaignRoutes();
	if (!connections.length) return null;
	return (
		<section className='ed-contacts'>
			<h2>Connections</h2>
			{connections.slice(0, 5).map((c, i) => {
				const { icon: Icon, color } = getEntityConfig(c.typeLabel);
				return (
					<Link key={i} to={r.wikiEntity(c.typeLabel, c.id)}>
						<Icon size={16} color={color} />
						<span>{c.name}</span>
						<small>{c.role}</small>
					</Link>
				);
			})}
			<button onClick={open}>
				Explore network <ArrowRight size={14} />
			</button>
		</section>
	);
}
function SessionTools({ sessions, index, headings, body, large, resize }) {
	const routes = useCampaignRoutes();

	const jump = (e) => {
		const element = body.current.querySelectorAll('.prose :is(h1,h2,h3,h4)[id]')[Number(e.target.value)];
		element?.scrollIntoView({ block: 'start' });
		e.target.value = '';
	};
	return (
		<div className='ed-reader'>
			{headings.length > 0 && (
				<label>
					<List size={16} />
					Sections <span>{headings.length}</span>
					<select defaultValue='' aria-label='Jump to section' onChange={jump}>
						<option disabled value=''>
							Jump to section
						</option>
						{headings.map((h, i) => (
							<option value={i} key={i}>
								{stripMarkdown(h.text)}
							</option>
						))}
					</select>
				</label>
			)}
			<button
				aria-pressed={large}
				aria-label='Larger narrative text'
				onClick={() => {
					resize(!large);
				}}>
				Aa
			</button>
			<div className='ed-neighbors'>
				{[-1, 1].map((n) => {
					const s = index >= 0 ? sessions[index + n] : null;
					const Icon = n === -1 ? ChevronLeft : ChevronRight;
					const name = n === -1 ? 'Previous' : 'Next';
					return s ? (
						<Link
							key={n}
							title={s.session_title}
							aria-label={name + ' session, ' + s.session_title}
							to={routes.wikiEntity('session', s.session_id)}>
							<Icon size={17} />
							<span>{name}</span>
						</Link>
					) : (
						<button key={n} disabled aria-label={name + ' session'}>
							<Icon size={17} />
							<span>{name}</span>
						</button>
					);
				})}
			</div>
		</div>
	);
}

function PersonalQuests({ quests }) {
	const routes = useCampaignRoutes();
	const { entities } = useEntityFetching('quest');
	return (
		<section className='ed-quests'>
			<h2>Personal quests</h2>
			{quests.map((q) => {
				const entry = entities.find((e) => e.id === q.entity_id);
				const status = entry && getStatusInfo(entry).display;
				return (
					<Link key={q.entity_id} to={routes.wikiEntity('quest', q.entity_id)}>
						<ScrollText size={17} color={getEntityConfig('quest').color} />
						<strong>{q.entity_name}</strong>
						{status && <small>{status}</small>}
						<ChevronRight size={16} />
					</Link>
				);
			})}
		</section>
	);
}
export default function EntryLayout({ vm }) {
	const { raw, content, sidebar } = vm;
	const { type, attributes: a } = raw;
	const routes = useCampaignRoutes();
	const isSession = type === 'session';
	const [params, setParams] = useSearchParams();
	const list = tabs[type] ?? overviewTabs;
	const [sheetOpen, setSheetOpen] = useState(() => params.get('tab') === 'sheet');
	const active = list.find((t) => t[0] === params.get('tab'))?.[0] || list[0][0];
	const { data: sessions = [] } = useQuery({
		queryKey: ['timeline', routes.campaignId],
		queryFn: () => getTimeline(routes.campaignId),
		enabled: isSession,
	});
	const index = sessions.findIndex((s) => s.session_id === raw.id);
	const panel = useRef(null),
		nav = useRef(null);
	const positions = useRef({});
	const [large, resize] = useState(false);
	const anchor = useRef(null);
	useLayoutEffect(() => {
		const scroller = nav.current.closest('[data-wiki-scroll]');
		scroller.scrollTop = positions.current[active] ?? 0;
	}, [active]);

	const select = (key) => {
		if (active === key) return;
		const scroller = nav.current.closest('[data-wiki-scroll]');
		positions.current[active] = scroller.scrollTop;
		const offset =
			anchor.current.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
		positions.current[key] ??= Math.min(scroller.scrollTop, offset);
		setParams(
			(prev) => {
				prev.set('tab', key);
				return prev;
			},
			{ replace: true }
		);
	};
	const links = Array.isArray(raw.relationships) ? raw.relationships : [];
	const quests = links.filter(
		(r) => r.entity_type === 'quest' && ['quest_giver', 'quest_participant'].includes(r.type)
	);
	const gear = links.filter((r) => r.entity_type === 'item');
	const headings = extractHeaders(isSession ? content.narrative : content.summary);
	const events = content.history || [];
	const hasSidebar = !!(sidebar.traits.length || sidebar.connections.length);
	const story = (
		<SessionEvents.Provider value={isSession ? vm.raw.events : null}>
			<div className='ed-story' data-session-prose={isSession || undefined}>
				<EntityBody
					summary={isSession ? content.narrative : content.summary}
					sections={isSession ? [] : content.sections}
					levelUp={content.levelUp}
					objectives={content.objectives}
					combatRounds={content.combatRounds}
					narrativeTimeline={content.narrativeTimeline}
					timelineMode={content.timelineMode}
					mapImageUrl={content.mapImageUrl}
					mapMarkers={content.mapMarkers}
				/>
			</div>
		</SessionEvents.Provider>
	);
	return (
		<div className={'ed ed-' + type}>
			<Cover vm={vm} session={sessions[index]} />

			<div ref={anchor} />
			<nav className='ed-tabs' ref={nav} aria-label='Entry views'>
				{list.map(([id, label, Icon]) => (
					<button key={id} onClick={() => select(id)} aria-pressed={active === id}>
						<Icon size={16} />
						{label}
					</button>
				))}
			</nav>
			<div ref={panel} key={active} className={'ed-panel' + (large ? ' ed-large' : '')}>
				{active === 'narrative' && (
					<>
						<SessionTools
							large={large}
							resize={resize}
							sessions={sessions}
							index={index}
							headings={headings}
							body={panel}
						/>
						{story}
					</>
				)}
				{active === 'bio' && (
					<div className='ed-overview'>
						<EntryAside tabs={nav} className='ed-sheet'>
							<h2>
								<ScrollText size={17} />
								Character sheet
							</h2>
							<Abilities a={a} />
							<button aria-expanded={sheetOpen} aria-controls='ed-sheet-body' onClick={() => setSheetOpen(!sheetOpen)}>
								<ScrollText size={16} />
								Skills, saves & gear
								<ChevronRight size={16} />
							</button>
							<div id='ed-sheet-body'>
								<CharacterSidebar attributes={a} gear={gear} quests={quests} />
							</div>
						</EntryAside>
						<section>
							<h2>
								<BookOpen size={19} />
								Biography
							</h2>
							{headings.length > 0 && (
								<details className='ed-jump'>
									<summary>In this biography</summary>
									{headings.map((h, i) => (
										<button
											key={i}
											onClick={() =>
												panel.current.querySelectorAll('.prose :is(h1,h2,h3,h4)[id]')[i]?.scrollIntoView()
											}>
											{stripMarkdown(h.text)}
										</button>
									))}
								</details>
							)}
							{story}
						</section>
					</div>
				)}
				{active === 'profile' && (
					<div className={'ed-profile' + (hasSidebar ? '' : ' ed-unified')}>
						<div>
							{content.summary && <h2>Overview</h2>}
							{story}
							{!!events.length && (
								<section className='ed-events'>
									<h2>Events</h2>
									<EntityHistory events={events.slice(0, 2)} />
									{events.length > 2 && (
										<button onClick={() => select('events')}>
											All {events.length} events <ArrowRight size={14} />
										</button>
									)}
								</section>
							)}
						</div>
						{hasSidebar && (
							<EntryAside tabs={nav}>
								<EntitySidebar traits={sidebar.traits} />
								<Contacts connections={sidebar.connections} open={() => select('network')} />
							</EntryAside>
						)}
					</div>
				)}
				{(active === 'network' || active === 'mentions') && (
					<>
						{!!links.length && (
							<Suspense
								fallback={
									<div role='status' className='p-4 text-muted-foreground'>
										Loading connections...
									</div>
								}>
								<EntityLocalGraph entity={raw} relationships={links} height='ed-graph' className='mb-6' />
							</Suspense>
						)}
						{isSession ? (
							<SessionMentions mentions={content.mentions} />
						) : (
							<RelationshipNetwork relationships={links} />
						)}
					</>
				)}
				{(active === 'events' || active === 'chronicle') && (
					<div className='ed-history'>
						{active === 'chronicle' && !!quests.length && <PersonalQuests quests={quests} />}
						<h2>{isSession ? 'Session events' : 'Events'}</h2>
						{events.length ? <EntityHistory events={events} showSession={!isSession} /> : <p>No events recorded.</p>}
					</div>
				)}
			</div>
		</div>
	);
}
