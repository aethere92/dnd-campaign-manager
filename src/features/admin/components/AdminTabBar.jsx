export default function AdminTabBar({ tabs, activeTab, onChange }) {
	return (
		<div className='dm-tabs'>
			{tabs.map((tab) => (
				<button key={tab.id} type='button' onClick={() => onChange(tab.id)} aria-pressed={activeTab === tab.id}>
					{tab.icon && <tab.icon size={13} />}
					{tab.label}
				</button>
			))}
		</div>
	);
}
