import { useEffect, useState } from 'react';
import { mapImageUrl } from '../utils/mapSource';

// Gate the result by URL so a previous image never supplies a replacement's bounds.
export function useMapImage(path) {
	const url = mapImageUrl(path);
	const [result, setResult] = useState(null);
	useEffect(() => {
		if (!url) return;
		const image = new Image();
		image.onload = () =>
			setResult({
				url,
				bounds: [
					[-image.naturalHeight, 0],
					[0, image.naturalWidth],
				],
				image: true,
				maxZoom: 4,
			});
		image.onerror = () => setResult({ url, error: true });
		image.src = url;
		return () => {
			image.onload = null;
			image.onerror = null;
		};
	}, [url]);
	return result?.url === url ? result : null;
}
