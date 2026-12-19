import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Crown, LogOut, PenLine, Plus } from 'lucide-react';
import { clearDmPassword, isDmAuthenticated } from '@/shared/api/dmSession';
import { routes } from '@/app/routes';
import { useCampaign } from '@/features/campaign/CampaignContext';

export function DmAccess({ picker = false, choosing = false }) {
	const location = useLocation();
	const navigate = useNavigate();
	const { campaignId } = useCampaign();
	const active = isDmAuthenticated();
	const page = location.pathname + location.search + location.hash;
	const consolePath = routes.admin.root();
	const destination = picker ? consolePath : page;
	return (
		<div
			className={
				'flex items-center gap-2 shrink-0 text-sm font-medium ' +
				(picker ? 'justify-center rounded-full bg-black/40 px-3 text-white' : 'border-t border-border px-4 py-1')
			}>
			<Link
				className={
					'inline-flex min-h-11 items-center gap-2 rounded-md px-2 hover:text-primary ' +
					(picker ? 'text-[var(--brass)]' : active ? 'text-primary' : 'text-muted-foreground')
				}
				to={choosing ? routes.selectCampaign() : active ? consolePath : routes.admin.login()}
				state={active ? { origin: picker ? null : page, campaignId } : { destination }}>
				<Crown size={16} />
				{choosing ? 'Browse campaigns' : active ? 'DM Console' : 'DM Login'}
			</Link>
			{active && (
				<button
					type='button'
					className={
						'inline-flex items-center gap-2 min-h-11 px-2 ' +
						(picker ? 'text-white/80 hover:text-white' : 'text-muted-foreground hover:text-foreground')
					}
					title='Exit DM Mode'
					aria-label='Exit DM Mode'
					onClick={() => {
						clearDmPassword();
						navigate(page, { replace: true });
					}}>
					<LogOut size={16} />
					<span className='text-xs'>Exit</span>
				</button>
			)}
		</div>
	);
}

export function DmEditLink({ type, id, eventId, graphMode, compact, className = '' }) {
	const { pathname, search, hash } = useLocation();
	const { campaignId } = useCampaign();
	if (!isDmAuthenticated() || !type || type === 'event') return null;
	const Icon = id ? PenLine : Plus;
	const label = (id ? 'Edit ' : 'New ') + (eventId ? 'event' : type.replaceAll('_', ' '));
	return (
		<Link
			to={routes.admin.manage(type, id)}
			state={{ origin: pathname + search + hash, campaignId, eventId, graphMode, entryId: id }}
			title={label}
			aria-label={label}
			className={
				'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-primary hover:bg-primary/10 ' +
				className
			}>
			<Icon size={16} />
			{!compact && (id ? 'Edit' : 'New')}
		</Link>
	);
}
