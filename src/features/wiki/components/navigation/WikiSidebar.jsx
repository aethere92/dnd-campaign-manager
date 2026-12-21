import { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { LocateFixed, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { CollectionSidebar } from '@/features/navigation/components/CollectionSidebar';
import { WikiSidebarHeader } from './WikiSidebarHeader';
import { WikiSidebarList } from './WikiSidebarList';
import { buildIndex, visibleIndex, indexOrder, revealEntry } from './indexTree';

export function WikiSidebar({ navigation }) {
	const { pins } = useOutletContext();
	const { entityId } = useParams();
	const routes = useCampaignRoutes();
	const navigate = useNavigate();
	const { config, indexGroups: groups, isLoading, search, setSearch: searchFor } = navigation;
	const [mobile, setMobile] = useState(false);
	const [collapsed, setCollapsed] = useState(false);

	const [az, setAz] = useState(false);
	const [folded, setFolded] = useState(new Set());
	const [resultsFolded, setResultsFolded] = useState(new Set());
	const filtering = !!search.trim();
	const closed = filtering ? resultsFolded : folded;
	const setClosed = filtering ? setResultsFolded : setFolded;
	function updateSearch(value) {
		searchFor(value);
		setResultsFolded(new Set());
		if (box.current) box.current.scrollTop = 0;
	}
	const [jump, setJump] = useState(0);
	const box = useRef(null);
	const index = useMemo(() => buildIndex(groups, config.type), [groups, config.type]);
	const nodes = useMemo(() => visibleIndex(index, az, search), [index, az, search]);
	const order = az || filtering ? indexOrder(nodes, config.type) : index.entries;
	const current = order.findIndex((i) => i.id === entityId);
	const allClosed = index.branches.every((id) => closed.has(id));
	function toggle(id) {
		const next = new Set(closed);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		setClosed(next);
	}
	function showCurrent() {
		updateSearch('');
		setFolded(revealEntry(index.roots, entityId, folded));
		setJump((n) => n + 1);
	}
	useLayoutEffect(() => {
		const container = box.current;
		const row = container?.querySelector('[aria-current="page"]');
		if (!row) return;
		const offset = row.getBoundingClientRect().top - container.getBoundingClientRect().top;
		if (offset < 0 || offset + row.offsetHeight > container.clientHeight)
			container.scrollTop += offset - container.clientHeight / 3;
	}, [entityId, isLoading, mobile, collapsed, az, jump]);
	function move(delta) {
		const item = order[current + delta];
		if (!item) return;
		navigate(routes.wikiEntity(item.type, item.id));
		setMobile(false);
		setClosed(revealEntry(nodes, item.id, closed));
	}
	const panel = (
		<div className='cn-panel cn-index' style={{ '--cn-tone': config.color }}>
			<WikiSidebarHeader
				config={config}
				count={index.entries.length}
				mobile={mobile}
				close={() => (mobile ? setMobile(false) : setCollapsed(true))}
				search={search}
				searchFor={updateSearch}
				az={az}
				setAz={setAz}
				tree={!!groups[0]?.isTree}
				branches={index.branches.length > 0}
				allClosed={allClosed}
				toggleAll={() => setClosed(new Set(allClosed ? [] : index.branches))}
			/>
			<div className='cn-scroll cn-entries custom-scrollbar' ref={box}>
				<WikiSidebarList
					nodes={nodes}
					loading={isLoading}
					label={config.label}
					filtering={filtering}
					clear={() => updateSearch('')}
					controls={{ pins, closed, toggle, entityId, routes, select: () => setMobile(false) }}
				/>
			</div>
			{entityId && (
				<footer className='cn-foot'>
					<button onClick={showCurrent} disabled={!index.entries.some((i) => i.id === entityId)}>
						<LocateFixed />
						Show current
					</button>
					<button onClick={() => move(-1)} disabled={current <= 0} title='Previous entry' aria-label='Previous entry'>
						<ChevronLeft />
					</button>
					<button
						onClick={() => move(1)}
						disabled={current < 0 || current >= order.length - 1}
						title='Next entry'
						aria-label='Next entry'>
						<ChevronRight />
					</button>
				</footer>
			)}
		</div>
	);
	return (
		<CollectionSidebar
			label={config.label}
			color={config.color}
			mobile={mobile}
			collapsed={collapsed}
			setMobile={setMobile}
			setCollapsed={setCollapsed}>
			{panel}
		</CollectionSidebar>
	);
}
