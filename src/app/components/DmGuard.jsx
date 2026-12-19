import { useCampaign } from '@/features/campaign/CampaignContext';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isDmAuthenticated } from '@/shared/api/dmSession';
import { routes } from '@/app/routes';

/**
 * Gate for the /dm console. UX-only: it decides whether to *show* the editor, not
 * whether writes are allowed — the database enforces that via check_dm_password()
 * regardless of what renders. Without a password in the session, send the DM to
 * the login screen.
 *
 * Read at render time (not cached in state) so a logout elsewhere takes effect on
 * the next navigation.
 */
export const DmGuard = () => {
	const location = useLocation();
	const { campaignId } = useCampaign();
	if (!isDmAuthenticated()) {
		return (
			<Navigate
				to={routes.admin.login()}
				state={{ destination: location.pathname + location.search + location.hash, editor: location.state }}
				replace
			/>
		);
	}
	if (!campaignId && location.pathname === routes.admin.root()) {
		return <Navigate to={routes.selectCampaign()} state={{ chooseForConsole: true }} replace />;
	}
	return <Outlet />;
};
