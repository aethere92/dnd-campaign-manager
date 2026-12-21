import { IndexHeader } from '@/features/navigation/components/IndexHeader';
import { ListTree, Layers, ArrowDownAZ, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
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
	const expand = allClosed ? 'Expand all' : 'Collapse all';
	const find = 'Find ' + (label === 'NPCs' ? label : label.toLowerCase());
	return (
		<>
			<IndexHeader
				icon={Icon}
				label={label}
				count={count}
				mobile={mobile}
				close={close}
				search={search}
				searchFor={searchFor}
				find={find}
			/>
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
