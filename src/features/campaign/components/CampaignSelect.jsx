import { DmAccess } from '@/shared/components/ui/DmAccess';
import { useCampaignSelection } from '@/features/campaign/hooks/useCampaignSelection';
import { CampaignCard } from './CampaignCard';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useTheme } from '@/shared/hooks/useTheme';
import './campaign-select.css';

export default function CampaignSelect() {
	useTheme();
	const { chooseForConsole, campaigns, isLoading, selectCampaign, isError, retry } = useCampaignSelection();
	return (
		<main className='realm-picker custom-scrollbar'>
			<div className='realm-sky' aria-hidden='true'>
				<img src={import.meta.env.BASE_URL + 'images/c02/locs/feywild_header.webp'} alt='' />
				<div className='realm-embers' />
			</div>
			<div className='realm-stage'>
				<header>
					<div className='realm-crest' aria-hidden='true'>
						<svg viewBox='0 0 300 146' fill='none' stroke='currentColor'>
							<circle cx='150' cy='82' r='74' strokeDasharray='1 5' />
							<circle cx='150' cy='82' r='66' />
							<path d='M12 80H288 M47 80l103-64 103 64-103 62z' opacity='.6' />
							<path d='M25 74l6 6-6 6-6-6zM275 74l6 6-6 6-6-6zM150 2l6 6-6 6-6-6z' fill='currentColor' />
						</svg>
						<img src={import.meta.env.BASE_URL + 'logo_detailed.png'} alt='' />
					</div>
					<h1>{chooseForConsole ? 'Choose a campaign to manage' : 'Choose your campaign'}</h1>
				</header>
				{isLoading ? (
					<LoadingSpinner size='lg' text='Opening the archives…' />
				) : campaigns.length ? (
					<div className='realm-library'>
						{campaigns.map((campaign, index) => (
							<CampaignCard key={campaign.id} campaign={campaign} index={index} onSelect={selectCampaign} />
						))}
					</div>
				) : isError ? (
					<div role='alert'>
						Couldn’t load your campaigns. <button onClick={retry}>Try again</button>
					</div>
				) : (
					<p>No campaigns in the library yet.</p>
				)}
				<DmAccess picker choosing={chooseForConsole} />
			</div>
		</main>
	);
}
