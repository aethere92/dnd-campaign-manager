import { X, PanelRightClose, Search } from 'lucide-react';

export function IndexHeader({ icon: Icon, label, count, mobile, close, search, searchFor, find }) {
	const Close = mobile ? X : PanelRightClose;
	const action = mobile ? 'Close index' : 'Collapse index';

	return (
		<>
			<div className='cn-heading'>
				<Icon />
				<span className='truncate' title={label}>
					{label}
				</span>
				<span className='cn-count'>{count}</span>
				<button className='cn-icon' aria-label={action} title={action} onClick={close}>
					<Close />
				</button>
			</div>
			<label className='cn-search'>
				<Search />
				<input
					type='search'
					autoComplete='off'
					placeholder={find + '…'}
					aria-label={find}
					value={search}
					onChange={(e) => searchFor(e.target.value)}
				/>
			</label>
		</>
	);
}
