import { getActiveEntries } from '@/features/wiki/api/activeEntries';
import { useState, useRef, useLayoutEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
	BookOpen,
	ChevronRight,
	ArrowUpRight,
	LayoutGrid,
	Table2,
	List,
	Shield,
	Heart,
	Users,
	MapPin,
} from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { normalizeTypeParam } from '@/domain/entity/utils/entityUtils';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { stripMarkdown } from '@/shared/utils/textUtils';
import { useWikiNavigation } from '@/features/wiki/hooks/useWikiNavigation';
import { WikiSidebar } from '@/features/wiki/components/navigation/WikiSidebar';
import { getSwimlanes } from '@/features/wiki/config/viewStrategies';
import { PriorityIcon } from '@/features/wiki/components/navigation/sidebar/PriorityIcon';
import { StatusIcon } from '@/features/wiki/components/navigation/sidebar/StatusIcon';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import SmartMarkdown from '@/features/smart-text/SmartMarkdown';
import { EntityTableGroup } from '@/features/wiki/components/landing/EntityTableGroup';
import CollectionSearch from '@/shared/components/layout/CollectionSearch';

const art = (entity, kind = 'background') => resolveImageUrl(entity?.attributes, kind);
export default function WikiLandingPage() {
	const { type } = useParams();
	return <Collection key={type} type={normalizeTypeParam(type)} />;
}
function Collection({ type }) {
	const nav = useWikiNavigation();
	const { campaignId } = useCampaignRoutes();
	const { data: activeEntries = [] } = useQuery({
		queryKey: ['activeEntries', campaignId, type],
		queryFn: () => getActiveEntries(campaignId, type),
		enabled: !!campaignId && (type === 'character' || type === 'quest'),
		staleTime: 300000,
	});
	const { icon: Icon, labelPlural, color } = getEntityConfig(type);
	const [group, changeGroup] = useState('');
	const [mode, setView] = useState(['quest', 'session', 'encounter'].includes(type) ? 'List' : 'Grid');
	const [filter, setFilter] = useState('All');
	const lanes = getSwimlanes(nav.groups, type);
	const party = new Set(activeEntries.map((c) => c.id));
	const active = new Map(activeEntries.map((q) => [q.id, q]));

	const options =
		type === 'quest' ? ['All', 'Active', 'Completed', 'Failed'] : type === 'character' ? ['All', 'Party', 'Other'] : [];
	const accepts = (e) =>
		filter === 'All' ||
		(filter === 'Active'
			? active.has(e.id)
			: filter === 'Completed'
				? ['completed', 'success'].includes(e.status)
				: filter === 'Failed'
					? ['failed', 'abandoned'].includes(e.status)
					: filter === 'Party'
						? party.has(e.id)
						: !party.has(e.id));
	const geo = ['npc', 'location', 'encounter'].includes(type);
	const groups = lanes.map((g) => ({ ...g, items: g.items.filter(accepts) })).filter((g) => g.items.length);
	const shown = group ? groups.filter((g) => g.id === group) : groups;
	if (type === 'character' && groups.length)
		groups[0].items.sort((a, b) => Number(party.has(b.id)) - Number(party.has(a.id)));
	return (
		<div className='cp cp-wiki' style={{ '--tone': color }}>
			<WikiSidebar
				navigation={{
					...nav,
					setSearch: (value) => {
						changeGroup('');
						nav.setSearch(value);
					},
				}}
				className='lg:order-2 lg:border-l lg:border-border lg:h-full z-30 shrink-0'
			/>
			<div className='cp-main'>
				<div className='cp-bar'>
					<h1>
						<Icon color={color} />
						{type === 'session' ? 'Chronicles' : labelPlural}
						<em>{shown.reduce((sum, g) => sum + g.items.length, 0)}</em>
					</h1>
					<div className='cp-controls'>
						<CollectionSearch
							label={'Search ' + labelPlural.toLowerCase()}
							value={nav.search}
							update={(value) => {
								changeGroup('');
								nav.setSearch(value);
							}}
						/>
						<div className='cp-pills'>
							{Object.entries({ Grid: LayoutGrid, List, Table: Table2 }).map(([name, ViewIcon]) => (
								<button
									key={name}
									title={name}
									aria-label={name}
									aria-pressed={mode === name}
									onClick={() => setView(name)}>
									<ViewIcon size={17} />
								</button>
							))}
						</div>
					</div>
				</div>
				{(geo || type === 'session') && (
					<div className='cp-group'>
						{type === 'session' ? <BookOpen size={16} /> : <MapPin size={16} />}
						<select aria-label='Filter by group' value={group} onChange={(e) => changeGroup(e.target.value)}>
							<option value=''>{type === 'session' ? 'All arcs' : 'All areas'}</option>
							{lanes.map((g) => (
								<option key={g.id} value={g.id}>
									{g.title} ({g.items.length})
								</option>
							))}
						</select>
						{group && <button onClick={() => changeGroup('')}>Clear</button>}
					</div>
				)}
				{!!options.length && (
					<div className='cp-tabs'>
						{options.map((t) => (
							<button aria-pressed={filter === t} key={t} onClick={() => setFilter(t)}>
								{t}
							</button>
						))}
					</div>
				)}
				<div className='cp-shelf custom-scrollbar' key={filter + nav.search + group}>
					{nav.isLoading ? (
						<LoadingSpinner text='Loading entries…' />
					) : !shown.length ? (
						<p className='cp-empty'>No matching entries.</p>
					) : (
						shown.map((g) =>
							mode === 'Table' ? (
								<div className='cp-table' key={g.id}>
									<EntityTableGroup {...g} />
								</div>
							) : (
								<section key={g.id}>
									<GroupHeading group={g} isSession={type === 'session'} />
									<div className={mode === 'Grid' ? 'cp-grid' : 'cp-list'}>
										{g.items.map((e) => (
											<Entry key={e.id} e={e} quest={active.get(e.id)} party={party.has(e.id)} />
										))}
									</div>
								</section>
							)
						)
					)}
				</div>
			</div>
		</div>
	);
}
function GroupHeading({ group: g, isSession }) {
	const r = useCampaignRoutes();
	const [more, setMore] = useState(false);
	const [clipped, setClipped] = useState(false);
	const summary = useRef(null);
	useLayoutEffect(() => {
		const node = summary.current;
		if (!node || isSession || more) return;
		const observer = new ResizeObserver(() => setClipped(node.scrollHeight > node.clientHeight + 1));
		observer.observe(node);
		return () => observer.disconnect();
	}, [isSession, more, g.description]);
	if (!g.title || g.title === 'All Entries') return null;
	const stats = Object.entries(g.stats || {}).filter(([, n]) => n > 0);

	return (
		<div className='cp-section-head'>
			{g.parentTitle && <small>{g.parentTitle}</small>}
			{isSession && g.order < 999 && (
				<small>
					Arc {String(g.order).padStart(2, '0')} · {g.type}
				</small>
			)}
			<h3>
				{g.link ? (
					<Link to={r.wikiEntity(g.link.type, g.link.id)}>
						{g.title}
						<ArrowUpRight size={16} />
					</Link>
				) : (
					g.title
				)}
				<em>{g.items.length}</em>
			</h3>
			{g.description && (
				<div className='cp-summary'>
					<div ref={summary} className={!isSession && !more ? 'cp-short' : ''}>
						<SmartMarkdown>{g.description}</SmartMarkdown>
					</div>
					{(more || clipped) && (
						<button aria-expanded={more} onClick={() => setMore(!more)}>
							{more ? 'Show less' : 'Read more'}
						</button>
					)}
				</div>
			)}
			{!!stats.length && (
				<div className='cp-stats'>
					{stats.map(([label, n]) => (
						<span key={label}>
							{n} {label === 'npcs' ? 'NPCs' : label}
						</span>
					))}
				</div>
			)}
		</div>
	);
}
function Entry({ e, quest, party }) {
	const r = useCampaignRoutes(),
		a = e.attributes;
	const { icon: Icon } = getEntityConfig(e.type);
	const hero = e.type === 'character',
		isQuest = e.type === 'quest';
	const portrait = art(e, 'icon'),
		bg = art(e);
	const number = e.type === 'session' && e.name.match(/^\d+/)?.[0];
	const obj = quest?.objectives?.find((o) => o.status === 'active');
	const hp = a['hit points'] || a.hp,
		ac = a['armor class'] || a.ac;
	return (
		<Link className={'cp-entry ' + e.type} data-state={e.status} to={r.wikiEntity(e.type, e.id)}>
			{!isQuest && (
				<div className={'cp-pic ' + (!bg ? 'symbol' : '')}>
					{bg || portrait ? (
						<img alt='' loading='lazy' src={bg || portrait} />
					) : number ? (
						<strong className='cp-num'>{number}</strong>
					) : (
						<Icon size={26} />
					)}
					{party && (
						<small>
							<Users size={12} />
							Party
						</small>
					)}
				</div>
			)}
			<div className='cp-details'>
				<div className='cp-name'>
					{isQuest && <StatusIcon entity={e} />}
					<strong>{e.name}</strong>
				</div>
				{hero ? (
					<>
						<span>{e.heroSubtitle}</span>
						{(hp || ac) && (
							<div className='cp-vitals'>
								<Heart size={14} />
								{hp || '–'} HP <Shield size={14} />
								{ac || '–'} AC
							</div>
						)}
					</>
				) : (
					<>
						<p>{stripMarkdown(obj?.objective_update || obj?.description || e.description || '')}</p>
						<div className='cp-meta'>
							{isQuest ? (
								<>
									<span>{e.status}</span>
									{e.meta.priority && (
										<b className='cp-priority'>
											<PriorityIcon priority={e.meta.priority} />
											{e.meta.priority}
										</b>
									)}
								</>
							) : (
								e.footerLabel
							)}
						</div>
					</>
				)}
			</div>
			<ChevronRight className='cp-next' size={16} />
		</Link>
	);
}
