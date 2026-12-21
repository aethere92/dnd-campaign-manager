import { useState } from 'react';
import { ChevronRight, ChevronDown, Eye, EyeOff, MapPin, Layers, Navigation, CloudFog, Shapes } from 'lucide-react';

const icons = { paths: Navigation, overlays: Layers, areas: Shapes, atmosphere: CloudFog };
function VisibilityButton({ label, visible, onClick }) {
	const action = (visible ? 'Hide ' : 'Show ') + label;
	return (
		<button className='cn-icon' aria-label={action} title={action} onClick={onClick}>
			{visible ? <Eye style={{ color: 'var(--cn-gold)' }} /> : <EyeOff />}
		</button>
	);
}

function SidebarGroup({ group, viewModel, onFlyTo }) {
	const [open, setOpen] = useState(true);
	const { visibility, toggleItem, toggleGroup } = viewModel;
	const { items, label } = group;
	const count = items.filter((i) => visibility[i.id]).length;
	const Icon = icons[group.id] ?? MapPin;
	return (
		<>
			<div className='cn-group' style={{ paddingInline: 0 }}>
				<button className='flex-1 self-stretch px-1' aria-expanded={open} onClick={() => setOpen(!open)}>
					{open ? <ChevronDown /> : <ChevronRight />}
					<span className='cn-group-title'>{label}</span>
					<span className='cn-count' title='Visible / total'>
						{count}/{items.length}
					</span>
				</button>
				<VisibilityButton
					label={'all in ' + label}
					visible={count === items.length}
					onClick={() =>
						toggleGroup(
							items.map((i) => i.id),
							count !== items.length
						)
					}
				/>
			</div>
			{open && (
				<div className='cn-branch'>
					{items.map((item) => {
						const visible = visibility[item.id];
						function select() {
							if (!item.position) return toggleItem(item.id);
							if (!visible) toggleItem(item.id);
							onFlyTo(item.position);
						}
						return (
							<div key={item.id} className='cn-entry'>
								<button
									className='flex-1 min-h-11 lg:min-h-9 px-1 py-1.5'
									onClick={select}
									title={item.position ? 'Locate ' + item.label : undefined}>
									<Icon size={14} className='text-muted-foreground' />
									<span
										className='wrap-anywhere'
										style={{ color: visible ? 'var(--cn-ink)' : 'var(--muted-foreground)' }}>
										{item.label}
									</span>
								</button>
								<VisibilityButton label={item.label} visible={visible} onClick={() => toggleItem(item.id)} />
							</div>
						);
					})}
				</div>
			)}
		</>
	);
}

export function MapLayerList({ groups, viewModel, onFlyTo, empty = 'No map layers available.' }) {
	return (
		<div className='cn-scroll cn-entries custom-scrollbar'>
			{groups.map((group) => (
				<SidebarGroup key={group.id} group={group} viewModel={viewModel} onFlyTo={onFlyTo} />
			))}
			{!groups.length && <p className='cn-hint'>{empty}</p>}
		</div>
	);
}
