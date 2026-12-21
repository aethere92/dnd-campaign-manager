import { createPortal } from 'react-dom';
import { ListTree, PanelRightOpen } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { NavigationDrawer } from './NavigationDrawer';

export function CollectionSidebar({
	label,
	color,
	icon: Icon = ListTree,
	mobile,
	collapsed,
	setMobile,
	setCollapsed,
	children,
}) {
	const { indexSlot } = useOutletContext();
	return (
		<>
			{indexSlot &&
				createPortal(
					<button
						className='cn-browse'
						style={{ '--cn-tone': color }}
						onClick={() => setMobile(true)}
						aria-label={'Browse ' + label}>
						<Icon size={16} />
						{label}
					</button>,
					indexSlot
				)}
			{mobile ? (
				<NavigationDrawer side='right' label={label} onClose={() => setMobile(false)}>
					{children}
				</NavigationDrawer>
			) : (
				<aside className='cn-desktop cn-collection' aria-label={label}>
					{collapsed ? (
						<div className='cn-rail'>
							<button className='cn-reopen' title={'Expand ' + label} onClick={() => setCollapsed(false)}>
								<PanelRightOpen />
								<span>{label}</span>
							</button>
						</div>
					) : (
						children
					)}
				</aside>
			)}
		</>
	);
}
