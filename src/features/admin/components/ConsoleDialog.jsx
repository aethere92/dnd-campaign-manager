import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function ConsoleDialog({ title, close, children, actions, busy = false }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		const dialog = ref.current;
		dialog.showModal();
		dialog.querySelector('input')?.focus();
		return () => dialog.close();
	}, []);
	return (
		<dialog
			ref={ref}
			className='dm-dialog'
			aria-label={title}
			onCancel={(e) => {
				e.preventDefault();
				if (!busy) close();
			}}>
			<div className='dm-heading'>
				{title}
				<button type='button' className='dm-tool ml-auto' aria-label='Close' disabled={busy} onClick={close}>
					<X size={18} />
				</button>
			</div>
			<div className='dm-dialog-body'>{children}</div>
			<footer>
				<button type='button' className='dm-secondary' disabled={busy} onClick={close}>
					Cancel
				</button>
				{actions}
			</footer>
		</dialog>
	);
}
