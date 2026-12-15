import { CollapsibleGroup } from './CollapsibleGroup';
import { EntityListItem } from './EntityListItem';
export function SidebarTreeItem({ node, controls }) {
	if (!node.children.length) return <EntityListItem item={node.item} controls={controls} />;
	return (
		<CollapsibleGroup node={node} controls={controls}>
			{node.children.map((child) => (
				<SidebarTreeItem key={child.id} node={child} controls={controls} />
			))}
		</CollapsibleGroup>
	);
}
