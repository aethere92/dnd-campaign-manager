import { colorKeys, types } from './networkLayout';

// Keep transient pointer and camera updates off React's render path.
export function mountNetwork(canvas, scale, tip, layout, sprite, select) {
	const { nodes: N, edges: E, adj, centers, headers, categoryHeaders } = layout;
	const c = canvas,
		v = c.parentElement,
		ctx = c.getContext('2d');
	let mode = 0,
		z = 1,
		dx = 0,
		dy = 0,
		w,
		h,
		s,
		sx,
		sy,
		ox,
		oy,
		pick = -1,
		hover = -1,
		kind = -1,
		frame = 0;
	const imgs = new Map();
	function paint() {
		if (!frame)
			frame = requestAnimationFrame(() => {
				frame = 0;
				draw();
			});
	}
	for (const n of N) {
		if (!n.portrait || imgs.has(n.portrait)) continue;
		const image = new Image();
		imgs.set(n.portrait, image);
		image.onload = paint;
		image.src = n.portrait;
	}

	// Canvas pixels and serialized SVGs do not inherit later CSS changes.
	let palette,
		colors,
		symbols = [];
	function syncTheme() {
		const styles = getComputedStyle(c);
		const value = (key) => styles.getPropertyValue('--wg-' + key).trim();
		colors = colorKeys.map(value);
		palette = Object.fromEntries(
			['link', 'halo', 'label', 'minor', 'ring', 'stars', 'glow', 'node'].map((key) => [key, value(key)])
		);
		for (const img of symbols) img.onload = null;
		symbols = Array.from(sprite.children, (element, i) => {
			const svg = element.cloneNode(true);
			svg.setAttribute('stroke', colors[i]);
			const image = new Image();
			image.onload = paint;
			image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
			return image;
		});
		paint();
	}
	const themes = new MutationObserver(syncTheme);
	themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	syncTheme();

	function hideTip() {
		hover = -1;
		tip.hidden = true;
		paint();
	}
	// Positions use both viewport axes. Only radii and type use the smaller scale.
	function project(x, y) {
		return [ox + x * sx, oy + y * sy];
	}
	function pos(i) {
		return project(...N[i].p[mode]);
	}
	function fit() {
		z = 1;
		dx = 0;
		dy = 0;
		paint();
	}
	function resize() {
		w = v.clientWidth;
		h = v.clientHeight;
		const d = Math.min(2, window.devicePixelRatio || 1);
		c.width = w * d;
		c.height = h * d;
		ctx.setTransform(d, 0, 0, d, 0, 0);
		draw();
	}
	const titleBounds = [];
	function head(x, y, t) {
		const limit = mode === 3 ? 1400 : mode === 2 ? 360 : 410;

		[x, y] = project(x, y);
		const f = Math.max(w < 520 ? 8 : 10, 18 * s);
		ctx.font = '600 ' + f + 'px Georgia,serif';
		while (t.length > 3 && ctx.measureText(t).width > Math.max(58, limit * s)) t = t.slice(0, -2) + '\u2026';
		ctx.fillStyle = palette.ring;
		ctx.strokeStyle = palette.halo;
		ctx.lineWidth = 3;
		ctx.strokeText(t, x, y);
		ctx.fillText(t, x, y);
		const l = ctx.measureText(t).width / 2 + 6;
		titleBounds.push([x - l - 24 * s, y - f * 0.7, x + l + 24 * s, y + f * 0.7]);
		ctx.strokeStyle = palette.ring + '77';
		ctx.lineWidth = 0.8;
		for (const d of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(x + d * l, y);
			ctx.lineTo(x + d * (l + 24 * s), y);
			ctx.stroke();
			ctx.fillRect(x + d * (l + 24 * s) - 1, y - 1, 2, 2);
		}
	}
	function draw() {
		if (!w || h < 60 || w < 15) return;
		sx = ((w - 10) / 1560) * z;
		sy = ((h - 51) / 1060) * z;
		s = Math.min(sx, sy);
		sx = Math.min(sx, s * 1.52);
		sy = Math.min(sy, s * 1.95);
		ox = (w - 1560 * sx) / 2 + dx;
		oy = (h - 1060 * sy) / 2 + dy - 17;
		const a = hover >= 0 ? hover : pick;
		const lit = (i) => (a >= 0 ? i === a || adj[a].has(i) : kind < 0 || N[i].t === kind);
		const active = a >= 0 || kind >= 0;
		ctx.clearRect(0, 0, w, h);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		for (let i = 0; i < 470; i++) {
			ctx.fillStyle = i % 8 ? palette.stars : palette.ring + '50';
			ctx.fillRect(((i * 73.619) % 1) * w, ((i * i * 31.8713) % 1) * h, i % 8 ? 1 : 1.6, 1);
		}
		if (mode === 0)
			centers.forEach(([x, y], j) => {
				const [X, Y] = project(x, y),
					r = 290 * s;
				let g = ctx.createRadialGradient(X, Y, 0, X, Y, r);
				g.addColorStop(
					0,
					['#256352', '#3e6081', '#5d4376', '#9b4a32', '#357570', '#3b6084', '#755733', '#a67432', '#41455c'][j] +
						palette.glow
				);
				g.addColorStop(1, '#14151b00');
				ctx.fillStyle = g;
				ctx.fillRect(X - r, Y - r, 2 * r, 2 * r);
			});
		const points = N.map((n, i) => pos(i));
		function edge(e, on) {
			const [i, j] = e,
				[x, y] = points[i],
				[u, b] = points[j],
				A = N[i],
				B = N[j],
				same = A.g === B.g;
			ctx.strokeStyle = on ? colors[N[i === a ? j : i].t] : palette.link;
			ctx.globalAlpha = on ? 0.78 : active ? 0.035 : same && mode === 0 ? 0.28 : 0.12;
			ctx.lineWidth = on ? 1.35 : Math.max(0.55, 0.95 * Math.sqrt(s));
			ctx.beginPath();
			ctx.moveTo(x, y);
			if (mode === 0 && !same && !on) {
				const [ax, ay] = project(...centers[A.g]),
					[bx, by] = project(...centers[B.g]);
				ctx.bezierCurveTo(
					ax * 0.78 + bx * 0.22,
					ay * 0.78 + by * 0.22,
					bx * 0.78 + ax * 0.22,
					by * 0.78 + ay * 0.22,
					u,
					b
				);
			} else {
				const bend = (((i + j) % 7) - 3) * 0.035;
				ctx.quadraticCurveTo((x + u) / 2 + (b - y) * bend, (y + b) / 2 - (u - x) * bend, u, b);
			}
			ctx.stroke();
		}
		for (const e of E) edge(e, false);
		if (a >= 0) for (const e of E) if (e[0] === a || e[1] === a) edge(e, true);
		ctx.globalAlpha = active ? 0.55 : 1;
		titleBounds.length = 0;
		if (mode === 0) headers.forEach((args) => head(...args));
		if (mode === 2) categoryHeaders.forEach((args) => head(...args));
		if (mode === 3) {
			head(780, 28, 'First linked session   ·   Unassigned last');
		}
		ctx.globalAlpha = 1;
		const order = N.map((_, i) => i).sort((i, j) => (j === a ? 100 : N[j].r) - (i === a ? 100 : N[i].r));
		const occupied = titleBounds.slice();
		for (const i of order) {
			const n = N[i],
				[x, y] = points[i],
				col = colors[n.t],
				is = i === a,
				r = (n.rad = Math.max(2.5, (mode === 3 ? 15 : n.r) * s * (w < 520 ? 1 : 1.04)) * (is ? 1.32 : 1));
			if (x < -100 || x > w + 100 || y < -60 || y > h + 60) continue;
			ctx.globalAlpha = lit(i) ? 1 : 0.43;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, 7);
			ctx.fillStyle = palette.node;
			ctx.fill();
			ctx.strokeStyle = col;
			ctx.lineWidth = Math.max(0.85, r * 0.086);
			ctx.stroke();
			const im = imgs.get(n.portrait);
			if (n.t === 7) {
				ctx.font = 'bold ' + r * 0.95 + 'px system-ui';
				ctx.fillStyle = col;
				ctx.fillText(String(n.session).padStart(2, '0'), x, y);
			} else if (im?.naturalWidth) {
				ctx.save();
				ctx.clip();
				const side = Math.min(im.naturalWidth, im.naturalHeight);
				ctx.drawImage(
					im,
					(im.naturalWidth - side) / 2,
					(im.naturalHeight - side) * 0.25,
					side,
					side,
					x - r,
					y - r,
					2 * r,
					2 * r
				);
				ctx.restore();
			} else {
				const symbol = symbols[n.t];
				if (symbol?.naturalWidth) ctx.drawImage(symbol, x - r * 0.62, y - r * 0.62, r * 1.24, r * 1.24);
			}
			if (is || n.t === 0 || i === pick) {
				ctx.strokeStyle = is ? palette.ring : palette.ring + 'bb';
				ctx.lineWidth = is ? 2 : 0.9;
				ctx.beginPath();
				ctx.arc(x, y, r + Math.max(2, 3 * s), 0, 7);
				ctx.stroke();
			}
			occupied.push([x - r - 1, y - r - 1, x + r + 1, y + r + 1]);
		}
		for (const i of order) {
			const n = N[i],
				[x, y] = points[i],
				r = n.rad;
			if (!lit(i) || x < 0 || x > w || y < 0 || y > h) continue;
			const primary = n.t === 0 || n.r >= 17;
			if (!active && !primary && s < 0.5) continue;
			if (!active && s < 0.33) continue;
			const f = Math.min(16, Math.max(primary ? 10 : 9, (primary ? 13 : 11.5) * s));
			ctx.font = (primary ? '600 ' : '500 ') + f + 'px system-ui';
			let name = n.label,
				lim = Math.min(220, Math.max(56, 116 * s));
			if (i !== a && ctx.measureText(name).width > lim) {
				while (name.length > 2 && ctx.measureText(name + '…').width > lim) name = name.slice(0, -1);
				name += '…';
			}
			const tw = ctx.measureText(name).width + 4,
				hh = f + 2;
			for (const d of [1, -1]) {
				const Y = y + d * (r + hh / 2 + (n.t === 0 ? 5 : 3)),
					rect = [x - tw / 2, Y - hh / 2, x + tw / 2, Y + hh / 2];
				if (
					rect[0] < 0 ||
					rect[2] > w ||
					rect[1] < 0 ||
					rect[3] > h ||
					occupied.some((b) => rect[0] < b[2] && rect[2] > b[0] && rect[1] < b[3] && rect[3] > b[1])
				)
					continue;
				occupied.push(rect);
				ctx.globalAlpha = 1;
				ctx.strokeStyle = palette.halo;
				ctx.lineWidth = 3;
				ctx.lineJoin = 'round';
				ctx.strokeText(name, x, Y);
				ctx.fillStyle = n.t === 0 ? palette.ring : primary ? palette.label : palette.minor;
				ctx.fillText(name, x, Y);
				break;
			}
		}
		ctx.globalAlpha = 1;
		scale.textContent = Math.round(z * 100) + '%';
	}

	function zoom(f, x, y) {
		const next = Math.max(1, Math.min(7, z * f)),
			k = next / z;
		dx = (dx - x + w / 2) * k + x - w / 2;
		dy = (dy - y + h / 2 - 17) * k + y - h / 2 + 17;
		z = next;
		if (z === 1) fit();
		hideTip();
	}
	function hit(x, y) {
		let id = -1,
			best = Infinity;
		N.forEach((n, i) => {
			const [u, b] = pos(i),
				d = Math.hypot(u - x, b - y);
			if (d < best && d < Math.max(9, n.rad + 4)) {
				best = d;
				id = i;
			}
		});
		return id;
	}
	const pts = new Map();
	let moved = false;
	c.onpointerdown = (e) => {
		if (!pts.size) moved = false;
		pts.set(e.pointerId, [e.offsetX, e.offsetY]);
		c.setPointerCapture(e.pointerId);
		hideTip();
	};
	c.onpointermove = (e) => {
		const x = e.offsetX,
			y = e.offsetY;
		if (pts.has(e.pointerId)) {
			const [u, b] = pts.get(e.pointerId);
			if (!moved && Math.hypot(x - u, y - b) < 4) return;
			moved = true;
			if (pts.size === 2) {
				const [a, l] = [...pts].find(([id]) => id !== e.pointerId)[1];
				zoom(Math.hypot(x - a, y - l) / Math.max(1, Math.hypot(u - a, b - l)), (x + a) / 2, (y + l) / 2);
			} else {
				dx += x - u;
				dy += y - b;
				paint();
			}
			pts.set(e.pointerId, [x, y]);
			return;
		}

		const i = hit(x, y);
		if (i === hover) return;
		hover = i;
		paint();
		c.style.cursor = i < 0 ? 'grab' : 'pointer';
		tip.hidden = i < 0;
		if (i >= 0) {
			const n = N[i];
			tip.textContent = n.label;
			const small = document.createElement('small');
			small.textContent =
				types[n.t] + ' \u00b7 ' + adj[i].size + ' links' + (adj[pick]?.has(i) ? ' \u00b7 ' + adj[pick].get(i) : '');
			tip.append(small);
			tip.style.left = Math.max(4, Math.min(w - tip.offsetWidth - 5, x + 15)) + 'px';
			tip.style.top = Math.max(3, y - tip.offsetHeight - 12) + 'px';
		}
	};
	c.onpointerup = (e) => {
		pts.delete(e.pointerId);
		if (!moved) select(hit(e.offsetX, e.offsetY));
	};
	c.onpointercancel = (e) => pts.delete(e.pointerId);
	c.onpointerleave = hideTip;
	c.onwheel = (e) => {
		e.preventDefault();
		zoom(Math.exp(-e.deltaY * 0.0017), e.offsetX, e.offsetY);
	};
	c.onkeydown = (e) => {
		if (['+', '=', '-'].includes(e.key)) zoom(e.key === '-' ? 0.77 : 1.3, w / 2, h / 2);
	};
	const observer = new ResizeObserver(resize);
	observer.observe(v);
	resize();
	return {
		update(nextMode, nextPick, nextKind) {
			if (nextMode !== mode || pick !== nextPick) {
				hideTip();
				fit();
			}
			mode = nextMode;
			pick = nextPick;
			kind = nextKind;
			paint();
		},
		fit,
		zoom: (factor) => zoom(factor, w / 2, h / 2),
		destroy() {
			observer.disconnect();
			cancelAnimationFrame(frame);
			for (const img of imgs.values()) img.onload = null;
			themes.disconnect();
			for (const icon of symbols) icon.onload = null;
			c.onpointerdown =
				c.onpointerup =
				c.onpointermove =
				c.onpointercancel =
				c.onpointerleave =
				c.onwheel =
				c.onkeydown =
					null;
		},
	};
}
