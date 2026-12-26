import { useState } from 'react';
import { Scan, RotateCcw, Lock, Unlock, SlidersHorizontal, Blend, Ratio } from 'lucide-react';
import { useAtlasEditor } from '../AtlasEditorContext';
import { scaleBounds, getMidpoint } from '../utils/geometryUtils';
import SmartImageInput from '@/features/admin/components/SmartImageInput';
import Header from '../components/InspectorHeader';

const button =
	'inline-flex items-center justify-center gap-1.5 rounded-md bg-muted hover:text-primary px-2.5 py-2 text-xs font-medium';
function Adjust({ label, value, min, max, unit = '%', step = 1, change, log = false }) {
	const { dispatch } = useAtlasEditor();
	const [draft, setDraft] = useState(null);
	const begin = () => dispatch({ type: 'BEGIN_GESTURE' });
	const end = () => dispatch({ type: 'END_GESTURE' });
	const pos = (n) => (log ? Math.log10(Math.max(min, n)) : n);
	const low = pos(min),
		high = pos(max);
	const current = Math.min(high, Math.max(low, pos(value)));
	return (
		<div>
			<div className='flex items-center justify-between gap-2 text-[13px]'>
				<span>{label}</span>
				<label className='flex items-center gap-1 py-1 px-2 rounded-md border border-border bg-background focus-within:border-primary'>
					<input
						aria-label={label + ' value'}
						className='w-16 bg-transparent outline-none text-right tabular-nums'
						type='number'
						step={log ? 'any' : step}
						min={min}
						max={max}
						value={draft ?? Number(value.toFixed(log ? 4 : 2))}
						onKeyDown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								e.currentTarget.blur();
							}
						}}
						onFocus={(e) => {
							begin();
							e.target.select();
						}}
						onBlur={() => {
							setDraft(null);
							end();
						}}
						onChange={(e) => {
							setDraft(e.target.value);
							const n = e.target.valueAsNumber;
							if (Number.isFinite(n) && n >= min && n <= max) change(n);
						}}
					/>
					<span className='text-muted-foreground text-xs'>{unit}</span>
				</label>
			</div>
			<input
				aria-label={label}
				type='range'
				min={low}
				max={high}
				step={log ? 'any' : step}
				value={current}
				className='atlas-adjust'
				style={{ '--fill': ((current - low) / (high - low)) * 100 + '%' }}
				onPointerDown={(e) => {
					e.currentTarget.setPointerCapture(e.pointerId);
					begin();
				}}
				onLostPointerCapture={end}
				onBlur={end}
				onChange={(e) => change(log ? 10 ** e.target.valueAsNumber : e.target.valueAsNumber)}
			/>
		</div>
	);
}
export const OverlayForm = ({ data, actions, onClose, onDelete, onLocate }) => {
	const [a, b] = data.bounds;
	const width = Math.abs(b[1] - a[1]);
	const initial = data.referenceWidth || width || 1;
	const [ratio, setRatio] = useState(null);
	const update = (patch) => actions.updateOverlay(data._id, { referenceWidth: initial, ...patch });
	const locked = data.lockAspect !== false;
	const scale = (width / initial) * 100;
	const resize = (n) => {
		if (scale > 0) update({ bounds: scaleBounds(data.bounds, n / scale) });
	};
	function fit(aspect) {
		const [y, x] = getMidpoint(a, b);
		const w = (width || initial) / 2;
		update({
			bounds: [
				[y + w / aspect, x - w],
				[y - w / aspect, x + w],
			],
			lockAspect: true,
			fitOnLoad: false,
		});
	}
	return (
		<div className='flex flex-col h-full'>
			<Header title='Overlay' onDelete={onDelete} onClose={onClose} />
			<div className='flex-1 overflow-y-auto custom-scrollbar divide-y divide-border'>
				<section className='p-4 space-y-3'>
					<input
						aria-label='Overlay name'
						className='text-sm font-semibold bg-background border border-border rounded-md px-3 py-2 w-full'
						value={data.name || ''}
						onChange={(e) => update({ name: e.target.value })}
						placeholder='Overlay name'
					/>
					<SmartImageInput
						compact
						value={data.image || ''}
						onChange={(e) => {
							setRatio(null);
							update({ image: e.target.value });
						}}
						onPreviewLoad={(img) => {
							const aspect = img.naturalWidth / img.naturalHeight;
							setRatio(aspect);
							if (data.fitOnLoad) fit(aspect);
						}}
						placeholder='Choose an image or paste URL'
					/>
					<div className='flex items-center justify-between gap-2'>
						<button type='button' className={button} onClick={() => onLocate(data._id)}>
							<Scan size={14} />
							Zoom to image
						</button>
						<label className='flex items-center gap-2 text-[13px]'>
							Show on load
							<input
								className='accent-primary size-4'
								type='checkbox'
								checked={!!data.visibleOnLoad}
								onChange={(e) => update({ visibleOnLoad: e.target.checked })}
							/>
						</label>
					</div>
				</section>
				<section className='p-4 space-y-3'>
					<div className='flex items-center justify-between'>
						<h3 className='flex items-center gap-2 text-sm font-semibold'>
							<SlidersHorizontal size={15} className='text-primary' />
							Transform
						</h3>
						<button
							type='button'
							className={button}
							aria-pressed={locked}
							onClick={() => update({ lockAspect: !locked })}>
							{locked ? <Lock size={13} /> : <Unlock size={13} />}
							{locked ? 'Locked ratio' : 'Free resize'}
						</button>
					</div>
					<Adjust label='Scale' min={0.001} max={10000} log value={scale} change={resize} />
					<div className='flex gap-1.5'>
						{[0.5, 2].map((n) => (
							<button type='button' key={n} className={button} onClick={() => resize(scale * n)}>
								{n === 0.5 ? 'Half' : 'Double'}
							</button>
						))}
						<button type='button' className={button} onClick={() => resize(100)}>
							100%
						</button>
						<button
							type='button'
							className={button + ' ml-auto disabled:opacity-40'}
							disabled={!ratio}
							onClick={() => fit(ratio)}>
							<Ratio size={14} />
							Fit ratio
						</button>
					</div>
					<Adjust
						label='Rotation'
						min={-180}
						max={180}
						step={0.1}
						unit='deg'
						value={Number(data.rotation || 0)}
						change={(rotation) => update({ rotation })}
					/>
					<div className='flex gap-1.5'>
						{[-90, 90].map((n) => (
							<button
								type='button'
								key={n}
								className={button}
								onClick={() => update({ rotation: ((Number(data.rotation || 0) + n + 540) % 360) - 180 })}>
								{n > 0 ? '+90' : '-90'}&deg;
							</button>
						))}
						<button type='button' className={button + ' ml-auto'} onClick={() => update({ rotation: 0 })}>
							<RotateCcw size={13} />
							Straighten
						</button>
					</div>
				</section>
				<section className='p-4 space-y-3'>
					<h3 className='flex items-center gap-2 text-sm font-semibold'>
						<Blend size={16} className='text-primary' />
						Blend
					</h3>
					<Adjust
						label='Opacity'
						min={0}
						max={100}
						value={(data.opacity ?? 1) * 100}
						change={(v) => update({ opacity: v / 100 })}
					/>
					<Adjust
						label='Edge softness'
						min={0}
						max={50}
						value={Number(data.feather || 0)}
						change={(feather) => update({ feather })}
					/>
				</section>
			</div>
		</div>
	);
};
