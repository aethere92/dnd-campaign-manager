import { useEntityView } from '@/features/wiki/hooks/useEntityView';
import EntryLayout from '@/features/wiki/layouts/EntryLayout';

export default function WikiEntryView({ entity }) {
	const viewModel = useEntityView(entity);
	if (!viewModel) return null;
	return <EntryLayout key={viewModel.raw.id} vm={viewModel} />;
}
