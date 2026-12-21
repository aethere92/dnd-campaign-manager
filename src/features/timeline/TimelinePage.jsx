import { sessionLabel, sessionName } from '@/domain/entity/utils/sessionTitle';
import { useEffect, useMemo, useRef, memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
	BookOpen,
	Calendar,
	ChevronDown,
	ChevronsDown,
	ChevronsUp,
	ArrowUpRight,
	Search,
	ArrowDownToLine,
} from 'lucide-react';
import { useTimeline } from '@/features/timeline/hooks/useTimeline';
import { TimelineEvent } from '@/features/timeline/components/TimelineEvent';
import { TableOfContents } from '@/features/table-of-contents/TableOfContents';
import SmartMarkdown from '@/features/smart-text/SmartMarkdown';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { formatDate } from '@/shared/utils/textUtils';
import { useEntityIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import './timeline.css';

const marker = (item) => 'history-' + item.id;
function Arc({ item, locations }) {
	const place = locations.find((l) => l.name && item.title.toLowerCase().includes(l.name.toLowerCase()));
	const art = resolveImageUrl(place?.attributes, 'background', place?.id);
	return (
		<section className='ht-arc' id={marker(item)}>
			<div className='ht-heading'>
				{art && <div className='ht-art' style={{ backgroundImage: 'url(' + art + ')' }} />}
				<i className='ht-book'>
					<BookOpen size={20} />
				</i>
				<div className='ht-kicker'>Narrative arc</div>
				<h2>{item.title}</h2>
			</div>
			{item.description && (
				<div className='ht-text'>
					<SmartMarkdown>{item.description}</SmartMarkdown>
				</div>
			)}
		</section>
	);
}

const Session = memo(function Session({ item, toggle, isExpanded }) {
	const r = useCampaignRoutes();
	const { title, events, hasActiveSearch, synopsis } = item;
	const number = sessionLabel(title, item.number);
	const name = sessionName(title);
	const href = r.wikiEntity('session', item.id);
	const canToggle = !hasActiveSearch && !!events.length;
	return (
		<section className='ht-session' id={marker(item)}>
			<div className='ht-meta'>
				<i />
				<strong>Session {number}</strong>
				<time>
					<Calendar size={13} />
					{formatDate(item.dateLabel)}
				</time>
			</div>
			<div className='ht-row'>
				<h3>
					{canToggle ? (
						<button onClick={() => toggle(item.id)} aria-expanded={isExpanded} aria-controls={'events-' + item.id}>
							{name}
							<ChevronDown size={18} />
						</button>
					) : (
						<Link to={href}>{name}</Link>
					)}
				</h3>
				<Link className='ht-link' to={href} aria-label={'Read ' + title} title='Open chronicle'>
					<span>Chronicle</span>
					<ArrowUpRight size={16} />
				</Link>
			</div>
			{synopsis && (
				<div className='ht-text'>
					<SmartMarkdown>{synopsis}</SmartMarkdown>
				</div>
			)}
			{!!events.length && (
				<div id={'events-' + item.id} className='ht-events' hidden={!isExpanded}>
					{isExpanded &&
						events.map((event) => <TimelineEvent sessionId={item.id} key={event.id} event={event} id={event.id} />)}
				</div>
			)}
		</section>
	);
});

export default function TimelinePage() {
	const {
		timelineItems,
		collapsedSessions,
		error,
		refetch,
		searchQuery,
		setSearchQuery,
		isLoading,
		toggleSession,
		expandAll,
		collapseAll,
	} = useTimeline();
	const { list } = useEntityIndex();
	const locations = useMemo(() => list.filter((e) => e.type === 'location'), [list]);
	const scroll = useRef(null);
	const { state } = useLocation();
	useEffect(() => {
		if (!isLoading && state?.eventId) document.getElementById(state.eventId)?.scrollIntoView({ block: 'center' });
	}, [isLoading, state]);
	const toc = useMemo(
		() =>
			timelineItems.flatMap((item) => {
				if (item.type === 'arc_header') return [{ id: marker(item), text: item.title, depth: 1 }];
				return [
					{ id: marker(item), text: item.title, depth: 2 },
					...(item.hasActiveSearch || !collapsedSessions.has(item.id)
						? item.events.map((e) => ({ id: e.id, text: e.title, depth: 3 }))
						: []),
				];
			}),
		[timelineItems, collapsedSessions]
	);
	const sessions = timelineItems.filter((i) => i.type === 'session');
	const filtering = !!searchQuery.trim();
	const expanded = sessions.every((s) => !collapsedSessions.has(s.id) || !s.events.length);
	if (isLoading) return <LoadingSpinner text='Loading campaign history…' />;
	if (error && !timelineItems.length)
		return (
			<p role='alert'>
				Could not load campaign history.{' '}
				<button className='underline' onClick={() => refetch()}>
					Retry
				</button>
			</p>
		);
	function jump() {
		const last = sessions.at(-1);
		if (last) document.getElementById(marker(last))?.scrollIntoView({ block: 'start' });
	}
	return (
		<div className='ht'>
			<header className='ht-toolbar'>
				<h1>Campaign History</h1>
				<div className='ht-actions'>
					<label>
						<Search size={16} />
						<input
							aria-label='Filter events'
							placeholder='Filter events…'
							type='search'
							value={searchQuery}
							onChange={(e) => {
								scroll.current.scrollTop = 0;
								setSearchQuery(e.target.value);
							}}
						/>
					</label>
					{filtering ? (
						<span role='status'>
							{sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
						</span>
					) : (
						<button onClick={expanded ? collapseAll : expandAll}>
							{expanded ? <ChevronsUp size={16} /> : <ChevronsDown size={16} />}
							{expanded ? 'Collapse all' : 'Expand all'}
						</button>
					)}
					<button
						disabled={!sessions.length}
						onClick={jump}
						aria-label='Jump to latest session'
						title='Jump to latest session'>
						<ArrowDownToLine size={17} />
						<span>Latest</span>
					</button>
				</div>
			</header>
			<div ref={scroll} className='ht-scroll custom-scrollbar'>
				<div className='ht-layout'>
					<article>
						{!timelineItems.length && <p>No sessions match this search.</p>}
						{timelineItems.map((item) =>
							item.type === 'arc_header' ? (
								<Arc key={item.id} item={item} locations={locations} />
							) : (
								<Session
									key={item.id}
									item={item}
									toggle={toggleSession}
									isExpanded={filtering || !collapsedSessions.has(item.id)}
								/>
							)
						)}
					</article>
					<TableOfContents items={toc} className='ht-index' />
				</div>
			</div>
		</div>
	);
}
