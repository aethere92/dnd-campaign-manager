import { useState, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Network, Undo2 } from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { useGraph } from '@/features/graph/hooks/useGraph';
import CampaignNetwork from './components/CampaignNetwork';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import CollectionSearch from '@/shared/components/layout/CollectionSearch';

import { Face, GraphIndex } from './components/GraphIndex';
import { useEntityIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { orderConnections, orbitPoints, PAGE_SIZE, RADIUS } from './utils/focusLayout';
import './focus.css';
const matches = (v, q) =>
	String(v || '')
		.toLowerCase()
		.includes(q.trim().toLowerCase());
function Steps({ index, length, move, label }) {
	return (
		<div className='cp-steps'>
			<button aria-label={'Previous ' + label} disabled={index <= 0} onClick={() => move(index - 1)}>
				<ChevronLeft size={18} />
			</button>
			<button aria-label={'Next ' + label} disabled={index >= length - 1} onClick={() => move(index + 1)}>
				<ChevronRight size={18} />
			</button>
		</div>
	);
}

export default function GraphPage() {
	const { elements, isLoading, error, refetch } = useGraph();
	const graph = useRef(null);
	const { map } = useEntityIndex();
	const [highlight, mark] = useState(null);
	const r = useCampaignRoutes();
	const { state } = useLocation();
	const [stack, setStack] = useState(
			state?.graphMode === 'focus' ? [{ id: state.entryId, page: 0, filter: '', shown: [] }] : []
		),
		[query, search] = useState(''),
		[page, turn] = useState(0),
		[full, zoom] = useState(state?.graphMode !== 'focus'),
		[filter, setFilter] = useState('');
	const nodes = useMemo(
		() =>
			elements
				.filter((e) => e.group === 'nodes')
				.map(({ data }) => {
					const cached = map.get(data.id);
					const cover = resolveImageUrl(cached?.attributes, 'background', data.id);
					return { ...data, cover, portrait: cached?.iconUrl || data.portrait || cover };
				})
				.sort((a, b) => b.degree - a.degree),
		[elements, map]
	);
	const edges = useMemo(() => elements.filter((e) => e.group === 'edges').map((e) => e.data), [elements]);
	const focus =
		nodes.find((n) => n.id === stack.at(-1)?.id) ||
		nodes.find((n) => n.type === 'character' && n.label.toLowerCase() !== 'party') ||
		nodes[0];
	if (isLoading) return <LoadingSpinner text='Loading connections…' />;
	if (error && !focus)
		return (
			<div role='alert' className='cp-empty'>
				Could not load connections.{' '}
				<button className='underline' onClick={() => refetch()}>
					Retry
				</button>
			</div>
		);
	if (!focus) return <div className='cp-empty'>No connections recorded.</div>;
	const edgesById = new Map(
		edges
			.filter((e) => [e.source, e.target].includes(focus.id))
			.map((e) => [e.source === focus.id ? e.target : e.source, e])
	);
	const near = orderConnections(
		nodes.filter((n) => edgesById.has(n.id) && n.id !== focus.id),
		edgesById,
		stack
	);
	const related = near.filter((n) => !filter || n.type === filter);
	const visible = related.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
	const results = nodes.filter((n) => matches(n.label, query));
	const select = (next, restore) => {
		if (graph.current) graph.current.scrollTop = 0;
		mark(null);
		setStack(next);
		search('');
		turn(restore?.page ?? 0);
		setFilter(restore?.filter ?? '');
		zoom(false);
	};
	const visit = (n) =>
		select(
			n.id === focus.id
				? stack
				: [...stack, { id: n.id, from: focus.id, page, filter, shown: full ? [] : visible.map((item) => item.id) }]
		);
	const entry = focus.type === 'narrative_arc' ? r.timeline() : r.wikiEntity(focus.type, focus.id);
	const points = orbitPoints(visible);
	return (
		<>
			<CampaignNetwork nodes={nodes} edges={edges} active={full} onFocus={(n) => (n ? visit(n) : zoom(false))} />
			{!full && (
				<div ref={graph} className='cp cp-graph custom-scrollbar graph-focus'>
					<div className='cp-main'>
						<div className='cp-bar'>
							<h1>
								<Network />
								Graph
							</h1>
							<div className='cp-pills'>
								<button aria-pressed={full} onClick={() => zoom(true)}>
									Full network
								</button>
								<button aria-pressed={!full} onClick={() => zoom(false)}>
									Focus
								</button>
							</div>
						</div>
						<div className='cp-search'>
							<CollectionSearch label='Focus on an entry…' value={query} update={search} />
							{query && (
								<div className='cp-results custom-scrollbar'>
									{results.map((n) => (
										<button key={n.id} onClick={() => visit(n)}>
											<Face node={n} />
											{n.label}
											<em>{n.type}</em>
										</button>
									))}
									{!results.length && <p>No entries found</p>}
								</div>
							)}
							{stack.length > 0 && (
								<button onClick={() => select(stack.slice(0, -1), stack.at(-1))}>
									<Undo2 size={16} />
									Back
								</button>
							)}
						</div>
						<>
							<div className='cp-space'>
								<div className='cp-orbit'>
									<svg width='100%' height='100%' aria-hidden='true'>
										<circle cx='50%' cy='50%' r={RADIUS + '%'} fill='none' stroke='var(--quiet)' opacity='.28' />
										{points.map(({ n, x, y }) => (
											<line
												key={n.id}
												x1='50%'
												y1='50%'
												x2={x + '%'}
												y2={y + '%'}
												stroke={getEntityConfig(n.type).color}
												opacity={highlight === n.id ? 1 : 0.45}
												strokeWidth={highlight === n.id ? 2.5 : 1.25}
											/>
										))}
									</svg>
									{points.map(({ n, x, y }) => (
										<button
											className='cp-node'
											data-above={y < 49}
											data-lit={highlight === n.id}
											onMouseEnter={() => mark(n.id)}
											onMouseLeave={() => mark(null)}
											onFocus={() => mark(n.id)}
											onBlur={() => mark(null)}
											key={n.id}
											onClick={() => visit(n)}
											style={{ '--tone': getEntityConfig(n.type).color, left: x + '%', top: y + '%' }}
											title={
												n.label +
												' - ' +
												(edgesById.get(n.id).relationship?.replaceAll('_', ' ') || getEntityConfig(n.type).label)
											}>
											<Face node={n} />
											<b>{n.label}</b>
										</button>
									))}
									<Link className='cp-node central' title={'Open ' + focus.label} to={entry}>
										<Face node={focus} />
										<b>{focus.label}</b>
									</Link>
								</div>
							</div>
							<div className='cp-pages'>
								<span>
									{related.length ? page * PAGE_SIZE + 1 : 0}–{page * PAGE_SIZE + visible.length} of {related.length}{' '}
									connections
								</span>
								<Steps label='connections' index={page} length={Math.ceil(related.length / PAGE_SIZE)} move={turn} />
							</div>
						</>
					</div>
					<GraphIndex
						{...{ focus, entry, near, related, visible, edgesById, filter, visit, highlight, mark }}
						changeFilter={(type) => {
							turn(0);
							setFilter(type);
							mark(null);
						}}
					/>
				</div>
			)}
		</>
	);
}
