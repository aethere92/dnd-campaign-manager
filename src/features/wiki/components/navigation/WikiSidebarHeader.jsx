import {
	X,
	PanelRightClose,
	Search,
	ListTree,
	Layers,
	ArrowDownAZ,
	ChevronsDownUp,
	ChevronsUpDown,
} from 'lucide-react';
export function WikiSidebarHeader({
	config,
	count,
	mobile,
	close,
	search,
	searchFor,
	az,
	setAz,
	tree,
	branches,
	allClosed,
	toggleAll,
}) {
	const { Icon, label } = config;
	const Close = mobile ? X : PanelRightClose;
	const action = mobile ? 'Close index' : 'Collapse index';
	const expand = allClosed ? 'Expand all' : 'Collapse all';
	const find = 'Find ' + (label === 'NPCs' ? label : label.toLowerCase());
	return (
		<>
			<div className='cn-heading'>
				<Icon />
				{label}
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
			{branches && (
				<div className='cn-options'>
					<div role='group' aria-label='Index view'>
						<button aria-pressed={!az} onClick={() => setAz(false)}>
							{tree ? (
								<>
									<ListTree />
									Tree
								</>
							) : (
								<>
									<Layers />
									Groups
								</>
							)}
						</button>
						<button aria-pressed={az} onClick={() => setAz(true)}>
							<ArrowDownAZ />
							A–Z
						</button>
					</div>
					{!az && (
						<button className='cn-icon' title={expand} aria-label={expand} onClick={toggleAll}>
							{allClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
						</button>
					)}
				</div>
			)}
		</>
	);
}
