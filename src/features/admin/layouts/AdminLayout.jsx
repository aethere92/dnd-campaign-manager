import ConsolePanel from '../components/ConsolePanel';
import useConsolePanel from '../hooks/useConsolePanel';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import './console.css';
import { Menu } from 'lucide-react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useQuery } from '@tanstack/react-query';
import {
	Database,
	Users,
	MapPin,
	BookOpen,
	Scroll,
	Shield,
	Gem,
	LogOut,
	Play,
	Sword,
	Replace,
	Drama,
	Sun,
	Moon,
	Dice5, // Icon for D&D mode
} from 'lucide-react';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { getCampaigns } from '@/features/campaign/api/campaignService';
import { useTheme, THEMES } from '@/shared/hooks/useTheme'; // Import constant too
import { clearDmPassword } from '@/shared/api/dmSession';
import { routes } from '@/app/routes';

const NavItem = ({ to, icon: Icon, label }) => {
	const location = useLocation();
	const isActive = location.pathname.includes(to);

	return (
		<Link
			to={to}
			className={clsx(
				'flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200',
				isActive
					? 'bg-primary/10 text-primary dm-active'
					: 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
			)}>
			<Icon size={15} className={isActive ? 'text-primary' : 'opacity-70'} />
			{label}
		</Link>
	);
};

export default function AdminLayout() {
	const { campaignId, setCampaignId } = useCampaign();
	const { theme, cycleTheme } = useTheme(); // Use cycleTheme
	const navigate = useNavigate();
	const nav = useConsolePanel('(max-width: 1000px)');
	const { pathname, state } = useLocation();

	// Campaign list for the in-console switcher. Same cache key as everywhere else.
	const { data: campaigns = [] } = useQuery({ queryKey: ['campaigns'], queryFn: getCampaigns });

	// Switch campaign without leaving the console: every manager reads campaignId
	// from context and refetches, so setting it here is enough.
	const handleCampaignChange = (e) => {
		const value = e.target.value;
		setCampaignId(value || null);
		navigate(routes.admin.root(), { replace: true });
	};

	const handleSignOut = () => {
		clearDmPassword();
		navigate(campaignId ? routes.campaign.root(campaignId) : routes.selectCampaign(), { replace: true });
	};

	// A lookup, not a component. Declaring a component inside a render body makes
	// it a new type every render, which forces React to remount it.
	const ThemeIcon = theme === THEMES.DARK ? Moon : theme === THEMES.DND ? Dice5 : Sun;

	return (
		<div className='dm-shell flex h-dvh overflow-hidden bg-background text-foreground font-sans'>
			<ConsolePanel panel={nav} label='Navigation' side='navigation'>
				<div className='dm-heading'>
					<svg
						width='28'
						height='32'
						viewBox='0 0 36 40'
						fill='none'
						stroke='currentColor'
						strokeWidth='1.5'
						strokeLinejoin='round'
						className='text-primary'>
						<path d='M18 1 34 10 34 30 18 39 2 30 2 10Z M18 1V8L2 10 9 26 2 30M18 8 34 10 27 26 34 30M9 26 18 39 27 26 18 8 9 26Z' />
					</svg>
					<span className='font-serif font-bold text-lg'>DM Console</span>
				</div>
				<label className='dm-campaign'>
					<img
						src={
							resolveImageUrl(campaigns.find((c) => String(c.id) === String(campaignId))?.attributes, 'background') ||
							import.meta.env.BASE_URL + 'images/c02/locs/vraath_keep_header.webp'
						}
						alt=''
					/>
					<span>Campaign</span>
					<select value={campaignId || ''} onChange={handleCampaignChange}>
						<option value=''>Select campaign</option>
						{campaigns.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>
				<nav
					onClick={(e) => {
						if (e.target.closest('a')) nav.dismiss();
					}}
					className='flex-1 p-3 space-y-0.5 overflow-y-auto'>
					<div className='px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60'>
						System
					</div>
					<NavItem to='/dm/manage/campaign' icon={Database} label='Campaigns' />
					<NavItem to='/dm/tools/replace' icon={Replace} label='Find & Replace' />

					<div className='mt-4 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60'>
						Atlas
					</div>
					<NavItem to='/dm/tools/migration' icon={Database} label='Map Migration' />
					<NavItem to='/dm/tools/atlas' icon={MapPin} label='Atlas Manager' />
					<NavItem to='/dm/manage/map' icon={MapPin} label='Maps (DB)' />

					<div className='mt-4 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60'>
						Entities
					</div>
					<NavItem to='/dm/manage/character' icon={Users} label='Characters' />
					<NavItem to='/dm/manage/npc' icon={Users} label='NPCs' />
					<NavItem to='/dm/manage/location' icon={MapPin} label='Locations' />
					<NavItem to='/dm/manage/faction' icon={Shield} label='Factions' />
					<NavItem to='/dm/manage/item' icon={Gem} label='Items' />
					<NavItem to='/dm/manage/encounter' icon={Sword} label='Encounters' />

					<div className='mt-4 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60'>
						Campaign
					</div>
					<NavItem to='/dm/manage/session' icon={BookOpen} label='Chronicles' />
					<NavItem to='/dm/manage/narrative_arc' icon={Drama} label='Narrative Arcs' />
					<NavItem to='/dm/manage/quest' icon={Scroll} label='Quests' />
				</nav>

				<div className='p-3 border-t border-border space-y-1'>
					<button
						onClick={cycleTheme}
						className='flex items-center px-3 py-2 gap-2 text-sm text-muted-foreground capitalize hover:text-foreground'
						title='Cycle theme'>
						<ThemeIcon size={16} /> {theme} mode
					</button>
					{campaignId && (
						<Link
							to={state?.origin || routes.campaign.root(campaignId)}
							className='flex items-center gap-2 w-full px-3 py-2 text-xs font-bold uppercase tracking-wide text-emerald-700 hover:bg-emerald-500/10 rounded-md transition-colors dark:text-emerald-400 dark:hover:bg-emerald-900/20'
							title={`Return to Campaign ID: ${campaignId}`}>
							<Play size={14} /> {state?.origin ? 'Return without saving' : 'Enter Campaign'}
						</Link>
					)}

					<button
						onClick={handleSignOut}
						className='flex items-center gap-2 w-full px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted-foreground hover:text-red-600 hover:bg-red-500/10 rounded-md transition-colors text-left dark:hover:text-red-400 dark:hover:bg-red-900/20'>
						<LogOut size={14} /> Exit DM Mode
					</button>
				</div>
			</ConsolePanel>
			<main className='min-w-0 flex-1 h-full overflow-y-auto'>
				{!nav.visible && !pathname.startsWith('/dm/manage/') && (
					<button className='dm-tool' title='Open navigation' onClick={nav.open}>
						<Menu size={18} />
					</button>
				)}
				<Outlet context={nav} />
			</main>
		</div>
	);
}
