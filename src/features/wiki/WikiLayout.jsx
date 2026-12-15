import { Outlet, useParams } from 'react-router-dom';
import { useWikiNavigation } from './hooks/useWikiNavigation';
import { WikiSidebar } from '@/features/wiki/components/navigation/WikiSidebar';

export default function WikiLayout() {
	const { type } = useParams();
	return <CollectionLayout key={type} />;
}
function CollectionLayout() {
	const navigation = useWikiNavigation();
	return (
		<div className='relative flex h-full bg-background overflow-hidden'>
			<div data-wiki-scroll className='flex-1 min-w-0 overflow-y-auto relative z-0 custom-scrollbar'>
				<Outlet context={navigation} />
			</div>
			<WikiSidebar navigation={navigation} />
		</div>
	);
}
