import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { invalidateEntityData } from '../api/invalidateEntityData';

export function useRefreshEntities() {
	const client = useQueryClient();
	return useCallback(() => invalidateEntityData(client), [client]);
}
