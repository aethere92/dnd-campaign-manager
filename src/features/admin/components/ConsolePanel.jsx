import { useEffect, useRef } from 'react';
import { PanelLeftClose, PanelRightClose, X } from 'lucide-react';

export default function ConsolePanel({ panel, label, side, children }) {
	const ref = useRef(null);
	const Close = panel.compact ? X : side === 'right' ? PanelRightClose : PanelLeftClose;
	useEffect(() => {
		const dialog = ref.current;
		if (!dialog) return;
		if (panel.visible) dialog.showModal();
		else dialog.close();
	}, [panel.compact, panel.visible]);
	const content = (
		<aside aria-label={label} className={'dm-panel dm-' + side} hidden={!panel.visible}>
			<button type='button' className='dm-tool dm-close' title={'Close ' + label} onClick={panel.close}>
				<Close size={17} />
			</button>
			{children}
		</aside>
	);
	if (!panel.compact) return content;
	return (
		<dialog
			ref={ref}
			aria-label={label}
			className={'dm-drawer dm-drawer-' + side}
			onCancel={panel.dismiss}
			onClick={(e) => {
				if (e.target === e.currentTarget) panel.dismiss();
			}}>
			{content}
		</dialog>
	);
}
