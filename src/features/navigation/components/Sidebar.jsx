import { DmAccess } from '@/shared/components/ui/DmAccess';
import { useTheme } from '@/shared/hooks/useTheme';
import { useState } from 'react';
import { PanelLeftOpen, Search } from 'lucide-react';
import { useSearch } from '@/features/search/SearchContext';
import { useEntityIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { NavigationDrawer } from './NavigationDrawer';
import { SidebarHeader } from './SidebarHeader';
import { SidebarNav } from './SidebarNav';
import { SidebarFooter } from './SidebarFooter';

export const Sidebar = ({ vm, pins }) => {
	const { sidebarOpen, setSidebarOpen, campaign, navStructure, currentPath, navigateTo, onSwitchCampaign } = vm;
	const [collapsed, setCollapsed] = useState(false);
	const theme = useTheme();
	const { openSearch } = useSearch();
	const { list, map } = useEntityIndex();
	const routes = useCampaignRoutes();
	const counts = {};
	for (const item of list) counts[item.type] = (counts[item.type] || 0) + 1;
	const items = navStructure
		.flatMap((g) => g.items)
		.map((item) => ({
			...item,
			count: item.isWiki && list.length ? (counts[item.key] ?? 0) : null,
			active: item.matchByPrefix
				? currentPath === item.path || currentPath.startsWith(item.path + '/')
				: currentPath === item.path,
		}));
	const bookmarks = pins.ids
		.map((id) => map.get(id))
		.filter(Boolean)
		.map((item) => {
			const path = routes.wikiEntity(item.type, item.id);
			return { ...item, path, active: path === currentPath };
		});
	const close = () => setSidebarOpen(false);
	const content = (mobile) => (
		<div className='cn-panel cn-left'>
			<SidebarHeader
				campaign={campaign}
				onSwitch={onSwitchCampaign}
				mobile={mobile}
				onToggle={mobile ? close : () => setCollapsed(true)}
				onSearch={() => {
					close();
					openSearch();
				}}
			/>
			<SidebarNav items={items} bookmarks={bookmarks} togglePin={pins.toggle} onNavigate={navigateTo} />
			<DmAccess />
			<SidebarFooter {...theme} onSwitch={onSwitchCampaign} />
		</div>
	);
	return (
		<>
			<aside className='cn-desktop cn-campaign' aria-label='Campaign navigation'>
				{collapsed ? (
					<div className='cn-rail custom-scrollbar'>
						<button aria-label='Expand navigation' title='Expand navigation' onClick={() => setCollapsed(false)}>
							<PanelLeftOpen />
						</button>
						<button aria-label='Search campaign' title='Search campaign' onClick={openSearch}>
							<Search />
						</button>
						{items.map(({ key, Icon, path, active, label }) => (
							<button
								key={key}
								aria-label={label}
								title={label}
								aria-current={active ? 'page' : undefined}
								onClick={() => navigateTo(path)}>
								<Icon />
							</button>
						))}
					</div>
				) : (
					content(false)
				)}
			</aside>
			{sidebarOpen && (
				<NavigationDrawer side='left' label='Campaign navigation' onClose={close}>
					{content(true)}
				</NavigationDrawer>
			)}
		</>
	);
};
