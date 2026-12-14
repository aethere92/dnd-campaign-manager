import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight, Network, Undo2 } from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { LAYOUT_CONFIG } from '@/features/graph/config/graphStyles';
import { useGraph } from '@/features/graph/hooks/useGraph';
import { CytoscapeCanvas } from '@/features/graph/components/CytoscapeCanvas';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import CollectionSearch from '@/shared/components/layout/CollectionSearch';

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

function Face({ node }) {
	const { icon: Icon, color } = getEntityConfig(node.type);
	return (
		<i style={{ '--tone': color }}>
			{node.image?.includes('/images/') ? <img src={node.image} alt='' /> : <Icon size={20} />}
		</i>
	);
}
// Cap hub spacing so dense campaigns still fit within the canvas at its minimum zoom.
const networkLayout = {
	...LAYOUT_CONFIG,
	idealEdgeLength: (edge) => Math.min(190, LAYOUT_CONFIG.idealEdgeLength(edge)),
	nodeRepulsion: (n) => Math.min(22000, LAYOUT_CONFIG.nodeRepulsion(n)),
	tilingPaddingHorizontal: 40,
	tilingPaddingVertical: 40,
};
export default function GraphPage() {
	const { elements, isLoading } = useGraph();
	const graph = useRef(null);
	const r = useCampaignRoutes();
	const [stack, setStack] = useState([]),
		[query, search] = useState(''),
		[page, turn] = useState(0),
		[full, zoom] = useState(true),
		[filter, setFilter] = useState('');
	const nodes = elements
		.filter((e) => e.group === 'nodes')
		.map((e) => e.data)
		.sort((a, b) => b.degree - a.degree);
	const edges = elements.filter((e) => e.group === 'edges').map((e) => e.data);
	const focus =
		nodes.find((n) => n.id === stack.at(-1)) ||
		nodes.find((n) => n.type === 'character' && n.label.toLowerCase() !== 'party') ||
		nodes[0];
	if (isLoading) return <LoadingSpinner text='Loading connections…' />;
	if (!focus) return <div className='cp-empty'>No connections recorded.</div>;
	const edgesById = new Map(
		edges
			.filter((e) => [e.source, e.target].includes(focus.id))
			.map((e) => [e.source === focus.id ? e.target : e.source, e])
	);
	const near = nodes.filter((n) => edgesById.has(n.id));
	const related = near.filter((n) => !filter || n.type === filter);
	const visible = related.slice(page * 6, page * 6 + 6);
	const results = nodes.filter((n) => matches(n.label, query));
	const select = (next) => {
		graph.current.scrollTop = 0;
		const rail = graph.current.querySelector('.cp-rail');
		if (rail) rail.scrollTop = 0;
		setStack(next);
		search('');
		turn(0);
		setFilter('');
		zoom(false);
	};
	const visit = (n) => select([...stack, n.id]);
	const entry = r.wikiEntity(focus.type, focus.id);
	const points = visible.map((n, i) => {
		const a = (i * 2 * Math.PI) / visible.length - Math.PI / 2;
		return { n, x: 50 + 34 * Math.cos(a), y: 49 + 35 * Math.sin(a) };
	});
	return (
		<div ref={graph} className={'cp cp-graph custom-scrollbar ' + (full ? 'cp-network' : '')}>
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
					{!full && (
						<button disabled={!stack.length} onClick={() => select(stack.slice(0, -1))}>
							<Undo2 size={16} />
							Back
						</button>
					)}
				</div>
				{full ? (
					<div className='cp-full bg-dot-grid'>
						<div className='cp-canvas'>
							<CytoscapeCanvas elements={elements} layoutConfig={networkLayout} />
						</div>
						<div className='cp-key'>
							{[...new Set(nodes.map((n) => n.type))].sort().map((type) => (
								<span key={type}>
									<b style={{ background: getEntityConfig(type).color }} />
									{getEntityConfig(type).label}
								</span>
							))}
						</div>
					</div>
				) : (
					<>
						<div className='cp-space'>
							<div className='cp-orbit'>
								<svg width='100%' height='100%' aria-hidden='true'>
									{points.map(({ n, x, y }) => (
										<line
											key={n.id}
											x1='50%'
											y1='49%'
											x2={x + '%'}
											y2={y + '%'}
											stroke={getEntityConfig(n.type).color}
											opacity='.7'
											strokeWidth='1.5'
										/>
									))}
								</svg>
								{points.map(({ n, x, y }) => (
									<button
										className='cp-node'
										key={n.id}
										onClick={() => visit(n)}
										style={{ left: x + '%', top: y + '%' }}
										title={n.label}>
										<Face node={n} />
										<b>{n.label}</b>
									</button>
								))}
								<Link className='cp-node central' to={entry}>
									<Face node={focus} />
									<b>{focus.label}</b>
								</Link>
							</div>
						</div>
						<div className='cp-pages'>
							<span>
								{page * 6 + 1}–{page * 6 + visible.length} of {related.length} connections
							</span>
							<Steps label='connections' index={page} length={Math.ceil(related.length / 6)} move={turn} />
						</div>
					</>
				)}
			</div>
			{!full && (
				<aside className='cp-rail custom-scrollbar'>
					<Link className='cp-focus' to={entry}>
						<Face node={focus} />
						<div>
							<small>{focus.type}</small>
							<strong>{focus.label}</strong>
						</div>
						<ArrowUpRight size={17} />
					</Link>
					<div className='cp-between'>
						<strong>Connections</strong>
						<select
							value={filter}
							aria-label='Connection type'
							onChange={(e) => {
								turn(0);
								setFilter(e.target.value);
								graph.current.scrollTop = 0;
								zoom(false);
							}}>
							<option value=''>All types</option>
							{[...new Set(near.map((n) => n.type))].map((t) => (
								<option key={t} value={t}>
									{getEntityConfig(t).labelPlural}
								</option>
							))}
						</select>
					</div>
					{related.map((n, i) => (
						<button key={n.id} aria-pressed={!full && Math.floor(i / 6) === page} onClick={() => visit(n)}>
							<Face node={n} />
							<div>
								{n.label}
								<span>{getEntityConfig(n.type).label}</span>
							</div>
							<ChevronRight size={15} />
						</button>
					))}
				</aside>
			)}
		</div>
	);
}
