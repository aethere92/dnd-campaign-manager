import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Only the local Vite server accepts snapshots. Never serve them from the web root.
export function atlasBackups() {
	return {
		name: 'atlas-draft-backups',
		apply: 'serve',
		configureServer(server) {
			const folder = resolve(server.config.root, '../Atlas draft backups');
			server.middlewares.use('/__atlas-backup', async (req, res) => {
				const end = (code) => {
					res.statusCode = code;
					res.end();
				};
				if (
					req.method !== 'POST' ||
					!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
					req.headers.origin !== 'http://' + req.headers.host ||
					req.headers['content-type'] !== 'application/json'
				)
					return end(403);
				try {
					const parts = [];
					let size = 0;
					for await (const part of req) {
						size += part.length;
						if (size > 6 * 1024 * 1024) return end(413);
						parts.push(part);
					}
					const raw = Buffer.concat(parts).toString();
					const { campaign_id, key, updated_at, data, config } = JSON.parse(raw);
					if (
						!/^[a-f0-9-]{36}$/.test(campaign_id) ||
						!/^[a-z0-9_-]{1,80}$/.test(key) ||
						!data?.annotations ||
						!config?.sizes ||
						new Date(updated_at).toISOString() !== updated_at
					)
						return end(400);
					await mkdir(folder, { recursive: true });
					await writeFile(
						resolve(folder, campaign_id + '_' + key + '_' + updated_at.replaceAll(':', '-') + '.json'),
						raw,
						{ flag: 'wx' }
					);
					end(201);
				} catch (error) {
					end(error.code === 'EEXIST' ? 204 : 500);
				}
			});
		},
	};
}
