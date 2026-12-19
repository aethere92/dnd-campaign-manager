import { isDmAuthenticated } from '@/shared/api/dmSession';
import { useState } from 'react';
import { useCampaignPins } from './hooks/useCampaignPins';
import './navigation.css';
import { Outlet } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useMainLayout } from '@/features/navigation/hooks/useMainLayout';
import { Sidebar } from './components/Sidebar';
import Breadcrumbs from '@/shared/components/ui/Breadcrumbs';
import GlobalSearch from '@/features/search/GlobalSearch';
import { SearchProvider, useSearch } from '@/features/search/SearchContext';

const MobileHeaderActions = ({ vm, setSlot }) => {
	const { openSearch } = useSearch();

	return (
		<div className='lg:hidden flex items-center gap-1 px-2 pb-1 pt-[calc(0.25rem+env(safe-area-inset-top))] border-b border-border bg-background/95 backdrop-blur-md shrink-0 sticky top-0 z-40 transition-all'>
			<button
				onClick={() => vm.setSidebarOpen(true)}
				className='p-2.5 text-muted-foreground hover:bg-muted rounded-full active:scale-95 transition-transform'
				aria-label='Open Menu'>
				<Menu size={24} strokeWidth={1.5} />
			</button>

			<h1 className='text-base font-serif font-bold truncate min-w-0 flex-1'>{vm.campaign?.name || 'Campaign'}</h1>

			{isDmAuthenticated() && (
				<span className='text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded'>DM</span>
			)}
			<button
				onClick={openSearch}
				className='p-2.5 text-muted-foreground hover:bg-muted rounded-full active:scale-95 transition-transform'
				aria-label='Search'>
				<Search size={24} strokeWidth={1.5} />
			</button>
			<div ref={setSlot} className='empty:hidden' />
		</div>
	);
};

export default function MainLayout() {
	const vm = useMainLayout();
	return <CampaignLayout key={vm.campaignId} vm={vm} />;
}
function CampaignLayout({ vm }) {
	const pins = useCampaignPins(vm.campaignId);
	const [indexSlot, setSlot] = useState(null);

	return (
		<SearchProvider>
			<div className='flex h-full w-full bg-background text-foreground overflow-hidden'>
				<Sidebar vm={vm} pins={pins} />
				<main className='flex-1 h-full overflow-hidden bg-background relative flex flex-col w-full'>
					{/* Mobile Header */}
					<MobileHeaderActions vm={vm} setSlot={setSlot} />

					{/* Desktop Breadcrumbs */}
					<div className='absolute top-4 left-6 z-40 hidden lg:block pointer-events-none'>
						<div className='pointer-events-auto'>
							<Breadcrumbs />
						</div>
					</div>

					{/* Content Area */}
					<div className='flex-1 overflow-hidden relative w-full'>
						<Outlet context={{ indexSlot, pins }} />
					</div>
				</main>

				<GlobalSearch />
			</div>
		</SearchProvider>
	);
}
