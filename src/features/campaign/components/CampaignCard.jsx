import { ArrowRight, Users, Map } from 'lucide-react';

export function CampaignCard({ campaign, index, onSelect }) {
	const { background_image: cover, icon, map_data: atlas } = campaign.attributes || {};
	const party = campaign.characterNames || [];
	const name = campaign.name || 'Untitled campaign';
	const fallback =
		import.meta.env.BASE_URL + 'images/c02/locs/' + (index % 2 ? 'feywild' : 'vraath_keep') + '_header.webp';
	return (
		<button
			className='realm-book'
			onClick={() => onSelect(campaign.id)}
			aria-label={'Enter ' + name}
			style={{ '--delay': Math.min(index, 5) * 85 + 'ms' }}>
			<img
				className='realm-art'
				src={cover || fallback}
				alt=''
				loading={index < 2 ? 'eager' : 'lazy'}
				onError={(e) => {
					const img = e.currentTarget;
					if (img.getAttribute('src') !== fallback) img.src = fallback;
					else img.hidden = true;
				}}
			/>
			<span className='realm-frame' aria-hidden='true' />
			<span className='realm-volume'>
				{icon && (
					<img
						src={icon}
						alt=''
						onError={(e) => {
							e.currentTarget.hidden = true;
						}}
					/>
				)}
				Campaign {String(campaign.campaign_id ?? index + 1).padStart(2, '0')}
			</span>
			<span className='realm-copy'>
				<strong>{name}</strong>
				{campaign.description && <span className='realm-synopsis'>{campaign.description}</span>}
				<span className='realm-facts'>
					<span title={party.join(', ')}>
						<Users />
						{party.length} {party.length === 1 ? 'hero' : 'heroes'}
					</span>
					<span>
						<Map />
						{atlas ? 'Atlas available' : 'No atlas'}
					</span>
				</span>
				<span className='realm-enter'>
					Enter campaign <ArrowRight />
				</span>
			</span>
		</button>
	);
}
