import { ChevronsUpDown, PanelLeftClose, Search, X } from 'lucide-react';
export function SidebarHeader({ campaign, onSwitch, mobile, onToggle, onSearch }) {
	const Toggle = mobile ? X : PanelLeftClose;
	const label = mobile ? 'Close menu' : 'Collapse navigation';
	return (
		<>
			<div
				className='cn-crest'
				style={campaign?.art ? { '--cn-land': 'url(' + JSON.stringify(campaign.art) + ')' } : undefined}>
				<button onClick={onSwitch} title={'Switch campaign · ' + (campaign?.name || 'Campaign')}>
					<svg
						className='cn-seal'
						viewBox='0 0 36 40'
						fill='none'
						stroke='currentColor'
						strokeWidth='1.5'
						strokeLinejoin='round'
						aria-hidden='true'>
						<path fill='#19171899' d='M18 1 34 10 34 30 18 39 2 30 2 10Z' />
						<path d='M18 1V8L2 10 9 26 2 30M18 8 34 10 27 26 34 30M9 26 18 39 27 26 18 8 9 26Z' />
					</svg>
					<span>
						<small>Campaign</small>
						<strong>{campaign?.name || 'Campaign'}</strong>
					</span>
					<ChevronsUpDown size={15} />
				</button>
				<button className='cn-icon' title={label} aria-label={label} onClick={onToggle}>
					<Toggle />
				</button>
			</div>
			<button className='cn-search' onClick={onSearch}>
				<Search />
				Search campaign{!mobile && <kbd>{/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>}
			</button>
		</>
	);
}
