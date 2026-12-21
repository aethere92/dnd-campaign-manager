import { useRefreshEntities } from './useRefreshEntities';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deleteRow } from '../api/adminService';

const labels = { session_events: 'event', encounter_actions: 'turn', quest_objectives: 'objective' };

// One active form per tab. Keep draft data out of the server cache until saved.
export function useChildRowManager({ queryKey, fetchFn, upsertFn, deleteTable, makeDraft, enabled }) {
	const refresh = useRefreshEntities();
	const {
		data: savedRows = [],
		isLoading: loading,
		error,
		refetch,
	} = useQuery({ queryKey, queryFn: fetchFn, enabled });
	const [formData, setFormData] = useState(null);
	const original = useRef(null);
	const [busy, setBusy] = useState(false);
	const pending = useRef(false);
	const label = labels[deleteTable];
	const editingId = formData?.id;
	const rows = String(editingId).startsWith('new-') ? [...savedRows, formData] : savedRows;

	function startEdit(row) {
		if (pending.current) return;
		if (formData && formData !== original.current && !confirm('Discard unsaved changes to this ' + label + '?')) return;
		original.current = row;
		setFormData(row);
	}
	const addNew = () => startEdit({ id: 'new-' + crypto.randomUUID(), ...makeDraft(savedRows) });
	const cancelEdit = () => setFormData(null);

	async function mutate(operation, afterWrite) {
		if (pending.current) return false;
		pending.current = true;
		setBusy(true);
		try {
			await operation();
			afterWrite?.();
			await refresh();
			return true;
		} catch (e) {
			alert('Could not update ' + label + '. ' + e.message);
			return false;
		} finally {
			pending.current = false;
			setBusy(false);
		}
	}
	const save = () => mutate(() => upsertFn(formData), cancelEdit);
	const remove = (id) => {
		if (!pending.current && confirm('Delete this ' + label + '?')) return mutate(() => deleteRow(deleteTable, id));
	};
	return {
		rows,
		loading,
		error,
		refetch,
		busy,
		editingId,
		formData,
		setFormData,
		addNew,
		startEdit,
		cancelEdit,
		save,
		remove,
	};
}
