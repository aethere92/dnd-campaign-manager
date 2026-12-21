import { useState } from 'react';
import { Map, Layers, MapPin, BookOpen } from 'lucide-react';
import { CollectionSidebar } from '@/features/navigation/components/CollectionSidebar';
import { IndexHeader } from '@/features/navigation/components/IndexHeader';
import { useAtlas } from '../context/AtlasContext';
import { MapLayerList } from './MapLayerList';
import { useAtlasSearch } from '../hooks/useAtlasSearch';

const tabs = [
	['places', MapPin, 'Places'],
	['paths', BookOpen, 'Journal'],
	['layers', Layers, 'Layers'],
];

export function AtlasSidebar() {
	const atlas = useAtlas();
	const { mapData, flyTo } = atlas;
	const [mobile, setMobile] = useState(false);
	const [collapsed, setCollapsed] = useState(false);
	const [tab, setTab] = useState('places');
	const { search, setSearch, groups, count } = useAtlasSearch(mapData, tab);
	if (!mapData) return null;
	const title = mapData.config.label || mapData.config.title || 'Atlas';
	return (
		<CollectionSidebar
			label='Atlas'
			color='var(--primary)'
			icon={Map}
			mobile={mobile}
			collapsed={collapsed}
			setMobile={setMobile}
			setCollapsed={setCollapsed}>
			<div className='cn-panel cn-index' style={{ '--cn-tone': 'var(--primary)' }}>
				<IndexHeader
					icon={Map}
					label={title}
					count={count}
					mobile={mobile}
					close={() => (mobile ? setMobile(false) : setCollapsed(true))}
					search={search}
					searchFor={setSearch}
					find='Search the whole map'
				/>
				{!search.trim() && (
					<div className='cn-options'>
						<div role='group' aria-label='Map contents'>
							{tabs.map(([id, Icon, label]) => (
								<button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
									<Icon />
									{label}
								</button>
							))}
						</div>
					</div>
				)}
				<MapLayerList
					key={search.trim() ? 'search' : tab}
					groups={groups}
					viewModel={atlas}
					onFlyTo={(pos) => {
						flyTo(pos);
						setMobile(false);
					}}
					empty={
						search.trim()
							? 'No matching map entries.'
							: 'No ' + tabs.find((t) => t[0] === tab)[2].toLowerCase() + ' entries on this map.'
					}
				/>
			</div>
		</CollectionSidebar>
	);
}
