import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { SidebarEmptyState } from './SidebarEmptyState';
import { SidebarTreeItem } from './sidebar/SidebarTreeItem';

export function WikiSidebarList({ nodes, loading, label, filtering, clear, controls }) {
	if (loading)
		return (
			<div className='p-8 flex justify-center'>
				<LoadingSpinner size='sm' text='Loading…' />
			</div>
		);
	if (!nodes.length)
		return filtering ? (
			<div className='cn-empty'>
				No matching entries.<button onClick={clear}>Clear search</button>
			</div>
		) : (
			<SidebarEmptyState label={label} />
		);
	return nodes.map((node) => <SidebarTreeItem key={node.id} node={node} controls={controls} />);
}
