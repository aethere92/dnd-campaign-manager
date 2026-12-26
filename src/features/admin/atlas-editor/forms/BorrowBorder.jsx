import { Marker, Polyline, Polygon } from 'react-leaflet';
import L from 'leaflet';
import { useAtlasEditor } from '../AtlasEditorContext';
import { borderPreview } from '../utils/border';
const button = 'border border-border bg-muted rounded px-2 py-1 hover:text-primary disabled:opacity-40';
export function BorrowBorder({ data }) {
	const { state, actions } = useAtlasEditor();
	const sources = state.areas.filter((a) => a._id !== data._id && a.points.length >= 3);
	if (!sources.length) return null;
	const b = state.border;
	const preview = borderPreview(state.areas, state.selection, b);
	if (!b)
		return (
			<button
				type='button'
				className={button}
				onClick={() => {
					if (!state.visibility.areas) actions.toggleVisibility('areas');
					actions.border({ source: sources[0]._id, ends: [], remove: [] });
				}}>
				Borrow a boundary
			</button>
		);
	const change = (props) => actions.border({ ...b, ...props });
	return (
		<div className='space-y-3 text-xs'>
			<strong>Copy boundary from</strong>
			<select
				className='bg-card border border-border rounded w-full p-2'
				value={b.source}
				onChange={(e) => change({ source: e.target.value, ends: [], remove: [] })}>
				{sources.map((a) => (
					<option key={a._id} value={a._id}>
						{a.name}
					</option>
				))}
			</select>
			<p>Pick two gold vertices in drawing order. The gold segment will be added after your last point.</p>
			<button type='button' className={button} onClick={() => change({ reverse: !b.reverse })}>
				Use other side
			</button>
			{data.points.length >= 3 && (
				<label className='flex items-center gap-2'>
					<input
						type='checkbox'
						checked={!!b.replace}
						onChange={(e) => change({ replace: e.target.checked, remove: [] })}
					/>
					Replace an existing edge
				</label>
			)}
			{b.replace && (
				<>
					<p>Choose two blue vertices on this area to replace, in the same direction.</p>
					<button type='button' className={button} onClick={() => change({ flip: !b.flip })}>
						Swap retained side
					</button>
				</>
			)}
			{preview?.invalid && (
				<p role='alert' className='text-destructive'>
					This would repeat a vertex or leave fewer than three corners. Change the endpoints or replace an edge.
				</p>
			)}
			<p>Copies vertices once. Each region keeps its own corner rounding. Check the dashed outline.</p>
			<div className='flex gap-2'>
				<button
					type='button'
					className={button}
					disabled={!preview || preview.invalid}
					onClick={() => {
						actions.updateArea(data._id, { points: preview.points });
						actions.border(null);
					}}>
					Use shared edge
				</button>
				<button type='button' className={button} onClick={() => actions.border(null)}>
					Cancel
				</button>
			</div>
		</div>
	);
}
export function BorderLayer() {
	const { state, actions } = useAtlasEditor();
	const { border: b, areas, selection } = state;
	const preview = borderPreview(areas, selection, b);
	const choosing = b.replace && b.ends.length === 2;
	const field = choosing ? 'remove' : 'ends';
	const area = areas.find((a) => a._id === (choosing ? selection.id : b.source));
	if (!area) return null;
	const color = choosing ? '#2563eb' : '#d97706';
	return (
		<>
			<Polyline interactive={false} positions={area.points.map((p) => p.coordinates)} color={color} weight={2} />
			{preview && (
				<>
					<Polygon
						interactive={false}
						positions={preview.points.map((p) => p.coordinates)}
						color='#fff'
						dashArray='6 4'
						fillOpacity={0.06}
					/>
					<Polyline interactive={false} positions={preview.side.map((p) => p.coordinates)} color='#ffc34c' weight={5} />
				</>
			)}
			{area.points.map((p, i) => (
				<Marker
					key={field + i}
					position={p.coordinates}
					zIndexOffset={2000}
					icon={L.divIcon({
						className: '',
						iconSize: [18, 18],
						html:
							'<div style="width:18px;height:18px;border-radius:50%;border:2px solid white;text-align:center;line-height:14px;color:white;background:' +
							color +
							'">' +
							(['A', 'B'][b[field].indexOf(i)] || '') +
							'</div>',
					})}
					eventHandlers={{
						click: () =>
							actions.border({ ...b, [field]: b[field].length === 1 && b[field][0] !== i ? [...b[field], i] : [i] }),
					}}
				/>
			))}
		</>
	);
}
