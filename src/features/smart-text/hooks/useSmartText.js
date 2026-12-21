import { useMemo } from 'react';
import { useEntityIndex } from './useEntityIndex';
import { linkMentions } from '../mentions';

export function useSmartText(text) {
	const { searchTokens, map } = useEntityIndex();
	return useMemo(() => linkMentions(text, searchTokens, map), [text, searchTokens, map]);
}
