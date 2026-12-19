import { DmEditLink } from '@/shared/components/ui/DmAccess';
import { useState, useRef, useMemo, useLayoutEffect, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
	Orbit,
	Network,
	Shapes,
	History,
	ChevronRight,
	X,
	Search,
	Maximize,
	ArrowLeft,
	Plus,
	Minus,
	User,
	ScrollText,
	Users,
	MapPin,
	Shield,
	Gem,
	Swords,
	BookOpen,
	BookMarked,
	CircleDot,
	Focus,
	ArrowUpRight,
} from 'lucide-react';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { networkLayout, types, colorKeys } from '../utils/networkLayout';
import { mountNetwork } from '../utils/networkCanvas';
import '../network.css';

const colors = colorKeys.map((key) => 'var(--wg-' + key + ')');
const modes = [
	['Communities', Orbit],
	['Constellation', Network],
	['Categories', Shapes],
	['Chronology', History],
];
const symbols = [User, ScrollText, Users, MapPin, Shield, Gem, Swords, BookOpen, BookMarked, CircleDot];

function Avatar({ node, size = 32 }) {
	const [failed, setFailed] = useState(null);
	const Icon = symbols[node.t];
	return node.portrait && node.portrait !== failed ? (
		<img
			src={node.portrait}
			style={{ '--c': colors[node.t] }}
			alt=''
			width={size}
			height={size}
			onError={() => setFailed(node.portrait)}
		/>
	) : (
		<span className='wg-avatar' style={{ width: size, height: size, color: colors[node.t] }}>
			<Icon />
		</span>
	);
}

function NetworkMap({ layout, mode, kind, pick, select }) {
	const canvas = useRef(null),
		tip = useRef(null),
		scale = useRef(null),
		api = useRef(null),
		sprite = useRef(null);
	useLayoutEffect(() => {
		const instance = mountNetwork(canvas.current, scale.current, tip.current, layout, sprite.current, select);
		api.current = instance;
		return () => instance.destroy();
	}, [layout, select]);
	useLayoutEffect(() => api.current.update(mode, pick, kind), [layout, mode, pick, kind, select]);
	return (
		<div className='wg-view'>
			<div hidden ref={sprite}>
				{symbols.map((Icon, i) => (
					<Icon key={i} size={64} color={colors[i]} />
				))}
			</div>
			<canvas ref={canvas} tabIndex={0} aria-label='Campaign graph. Press slash to search or plus and minus to zoom.' />
			<div className='wg-tip' ref={tip} hidden />
			{kind >= 0 && (
				<button className='wg-reset' onClick={() => select(-1)}>
					{types[kind]} · {layout.nodes.filter((n) => n.t === kind).length}
					<X />
				</button>
			)}
			<div className='wg-hint'>Select an entry to trace its connections</div>
			<div className='wg-zoom'>
				<button aria-label='Zoom out' onClick={() => api.current.zoom(0.77)}>
					<Minus />
				</button>
				<span ref={scale} className='wg-scale'>
					100%
				</span>
				<button aria-label='Zoom in' onClick={() => api.current.zoom(1.3)}>
					<Plus />
				</button>
				<button title='Fit all' aria-label='Fit all' onClick={() => api.current.fit()}>
					<Maximize />
				</button>
			</div>
		</div>
	);
}

export default function CampaignNetwork({ nodes, edges, onFocus, active }) {
	const { campaignRow } = useCampaign(),
		routes = useCampaignRoutes();
	const layout = useMemo(() => networkLayout(nodes, edges), [nodes, edges]);
	const { nodes: entries, adj, present } = layout;
	const { state } = useLocation();
	const [mode, setMode] = useState(0),
		[kind, setKind] = useState(-1),
		[path, setPath] = useState(state?.graphMode === 'network' ? [state.entryId] : []),
		[query, setQuery] = useState('');
	const input = useRef(null);
	const pick = path.length ? entries.findIndex((n) => n.id === path.at(-1)) : -1,
		selected = entries[pick];
	const select = useCallback(
		(index) => {
			const id = entries[index]?.id;
			setQuery('');
			input.current.blur();
			setKind(-1);
			setPath((prev) => (id == null ? [] : id === prev.at(-1) ? prev : [...prev, id]));
		},
		[entries]
	);
	useEffect(() => {
		if (!active) return;
		function key(e) {
			if (e.key === 'Escape') {
				if (input.current.value) {
					setQuery('');
					input.current.blur();
				} else select(-1);
			}
			if (
				e.key === '/' &&
				!e.ctrlKey &&
				!e.metaKey &&
				!e.altKey &&
				!e.target.closest('input,textarea,[contenteditable=true]')
			) {
				e.preventDefault();
				input.current.focus();
			}
		}
		window.addEventListener('keydown', key);
		return () => window.removeEventListener('keydown', key);
	}, [active, select]);
	const term = query.trim().toLowerCase();
	const found = term ? entries.flatMap((n, i) => (n.label.toLowerCase().includes(term) ? [i] : [])) : [];
	const links = selected
		? [...adj[pick]].sort(([a], [b]) => entries[a].t - entries[b].t || entries[a].label.localeCompare(entries[b].label))
		: [];
	function row(i, role) {
		const n = entries[i];
		return (
			<button key={n.id} className='entry' onClick={() => select(i)}>
				<Avatar node={n} />
				<span>
					{n.label}
					<small>
						{types[n.t]}
						{role ? ' · ' + role : ''}
					</small>
				</span>
				<ChevronRight />
			</button>
		);
	}
	return (
		<div className='world-graph' hidden={!active}>
			<header>
				<div className='brand'>
					<svg
						viewBox='0 0 36 40'
						fill='none'
						stroke='currentColor'
						strokeWidth='1.5'
						strokeLinejoin='round'
						aria-hidden='true'>
						<path d='M18 1 34 10 34 30 18 39 2 30 2 10Z M18 1V8L2 10 9 26 2 30M18 8 34 10 27 26 34 30M9 26 18 39 27 26 18 8 9 26Z' />
					</svg>
					<div>
						<small>Campaign graph</small>
						<strong>{campaignRow?.name || 'Graph'}</strong>
					</div>
				</div>
				<div className='modes'>
					{modes.map(([label, Icon], i) => (
						<button key={label} aria-pressed={mode === i} onClick={() => setMode(i)}>
							<Icon />
							{label}
						</button>
					))}
				</div>
				<div
					className='search'
					onBlur={(e) => {
						if (!e.currentTarget.contains(e.relatedTarget)) setQuery('');
					}}>
					<Search />
					<input
						ref={input}
						placeholder='Find an entry…'
						autoComplete='off'
						aria-label='Find an entry'
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter' && found.length) select(found[0]);
						}}
					/>
					<kbd>/</kbd>
					{term && (
						<div className='wg-results custom-scrollbar'>{found.length ? found.map((i) => row(i)) : 'No matches'}</div>
					)}
				</div>
				<button className='wg-focus' aria-label='Open Focus' title='Open Focus' onClick={() => onFocus(selected)}>
					<Focus />
					<span>Focus</span>
				</button>
			</header>
			<div className='wg-stage'>
				<NetworkMap {...{ layout, mode, kind, pick, select }} />
				{selected && (
					<aside aria-label='Connections'>
						<div className='info'>
							<button
								className='icon'
								disabled={path.length < 2}
								onClick={() => setPath(path.slice(0, -1))}
								aria-label='Previous entry'>
								<ArrowLeft />
							</button>
							<strong>Connections · {links.length}</strong>
							<button className='icon' onClick={() => select(-1)} aria-label='Close connections'>
								<X />
							</button>
						</div>
						<div className='hero'>
							<div className='meta'>
								<Avatar key={selected.id} node={selected} size={48} />
								<div>
									<small style={{ color: colors[selected.t] }}>{types[selected.t]}</small>
									<h2>{selected.label}</h2>
								</div>
							</div>
							<div className='wg-actions flex-wrap'>
								{selected.t <= 8 && <DmEditLink type={selected.type} id={selected.id} graphMode='network' />}
								{selected.t === 8 ? (
									<Link to={routes.timeline()}>
										Timeline <ArrowUpRight />
									</Link>
								) : (
									selected.t < 8 && (
										<Link to={routes.wikiEntity(selected.type, selected.id)}>
											Open entry <ArrowUpRight />
										</Link>
									)
								)}
								{links.length > 0 && (
									<button onClick={() => onFocus(selected)}>
										Focus <Focus />
									</button>
								)}
							</div>
						</div>
						<div className='wg-links custom-scrollbar' key={selected.id}>
							{links.length ? links.map(([i, role]) => row(i, role)) : <p>No recorded connections.</p>}
						</div>
					</aside>
				)}
			</div>
			<footer>
				<div className='legend'>
					{present.map((i) => (
						<button
							key={i}
							aria-pressed={kind === i}
							onClick={() => {
								setPath([]);
								setKind(kind === i ? -1 : i);
							}}>
							<i style={{ '--c': colors[i] }} />
							{types[i]}
						</button>
					))}
				</div>
				<span className='wg-stats'>
					{entries.length} entries · {layout.edges.length} connections
				</span>
			</footer>
		</div>
	);
}
