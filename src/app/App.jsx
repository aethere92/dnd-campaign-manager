import { useEffect } from 'react';
import { useMatch } from 'react-router-dom';
import { routePatterns } from './routes';
import { EntityIndexContext, useCampaignIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { TooltipProvider } from '@/features/smart-tooltip/TooltipContext';
import { CampaignProvider, useCampaign } from '@/features/campaign/CampaignContext';
import ErrorBoundary from '@/shared/components/ErrorBoundary';
import { AppRoutes } from './AppRoutes';

function AppContent() {
	const { campaignId } = useCampaign();
	const reader = useMatch(routePatterns.campaignScope + '/*');
	const editor = useMatch('/dm/*');
	const { index } = useCampaignIndex(
		(reader?.params.campaignId === campaignId && !reader?.params['*']?.startsWith('book')) ||
			(!!editor && editor.params['*'] !== 'login')
	);

	// 1. Set global texture
	useEffect(() => {
		const texturePath = `${import.meta.env.BASE_URL}images/global/backgrounds/background_texture.webp`;
		document.documentElement.style.setProperty('--bg-texture', `url('${texturePath}')`);
	}, []);

	// 2. Set Default App Title
	useEffect(() => {
		document.title = 'D&D Campaign Manager';
	}, []);

	return (
		<EntityIndexContext.Provider value={index}>
			<TooltipProvider>
				<AppRoutes />
			</TooltipProvider>
		</EntityIndexContext.Provider>
	);
}

export default function App() {
	return (
		<ErrorBoundary>
			<CampaignProvider>
				<AppContent />
			</CampaignProvider>
		</ErrorBoundary>
	);
}
