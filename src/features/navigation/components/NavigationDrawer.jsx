import { useLayoutEffect, useRef } from 'react';

// Native modal focus handling keeps keyboard navigation inside the open drawer.
export function NavigationDrawer({ side, label, onClose, children }) {
	const dialog = useRef(null);
	useLayoutEffect(() => {
		const panel = dialog.current;
		const desktop = window.matchMedia('(min-width: 64rem)');
		const close = () => panel.close();
		panel.showModal();
		desktop.addEventListener('change', close);
		return () => {
			desktop.removeEventListener('change', close);
			panel.close();
		};
	}, []);
	return (
		<dialog
			ref={dialog}
			className={'campaign-drawer ' + side}
			aria-label={label}
			onKeyDown={(e) => {
				if ((e.ctrlKey || e.metaKey) && e.key === 'k') onClose();
			}}
			onClose={(e) => {
				if (!e.currentTarget.open) onClose();
			}}
			onClick={(e) => {
				if (e.target === e.currentTarget) onClose();
			}}>
			{children}
		</dialog>
	);
}
