import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// CONFIGURATION
const IMAGE_ROOT = path.resolve(__dirname, '../public/images');
const OUTPUT_FILE = path.resolve(__dirname, '../src/features/admin/config/imageManifest.json');

// Files to process (we will convert these to .webp)
const INPUT_EXTENSIONS = ['.png', '.jpg', '.jpeg'];
// Files to include in the manifest
const VALID_EXTENSIONS = ['.webp', '.svg', '.gif'];

// Keep original art and animated GIFs intact. Never overwrite an existing WebP.
async function processDirectory(dir) {
	for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, item.name);
		if (item.isDirectory()) {
			await processDirectory(fullPath);
			continue;
		}
		const ext = path.extname(item.name);
		if (!item.isFile() || !INPUT_EXTENSIONS.includes(ext.toLowerCase())) continue;
		const output = fullPath.slice(0, -ext.length) + '.webp';
		if (fs.existsSync(output)) continue;
		const bytes = await sharp(fullPath).webp({ quality: 80, effort: 6, smartSubsample: true }).toBuffer();
		fs.writeFileSync(output, bytes, { flag: 'wx' });
	}
}

/**
 * 2. MANIFEST GENERATION
 * (Your original logic, adapted to look for the new file types)
 */
function scanDirForManifest(dir, categories = []) {
	const items = fs.readdirSync(dir);
	const filesInThisDir = [];

	for (const item of items) {
		const fullPath = path.join(dir, item);
		const stat = fs.statSync(fullPath);

		if (stat.isDirectory()) {
			scanDirForManifest(fullPath, categories);
		} else {
			// Only add files that match VALID_EXTENSIONS (mostly .webp and .svg now)
			if (VALID_EXTENSIONS.includes(path.extname(item).toLowerCase())) {
				filesInThisDir.push(item);
			}
		}
	}

	if (filesInThisDir.length > 0) {
		const relativePath = path.relative(IMAGE_ROOT, dir).replace(/\\/g, '/');

		const label = relativePath
			? relativePath
					.split('/')
					.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
					.join(' > ')
			: 'General';

		categories.push({
			category: label,
			path: `images/${relativePath ? relativePath + '/' : ''}`,
			files: filesInThisDir.sort(),
		});
	}

	return categories;
}

async function run() {
	if (!fs.existsSync(IMAGE_ROOT)) {
		console.error('❌ Directory public/images not found!');
		return;
	}

	console.log('🚀 Starting Image Optimization & Manifest Generation...');

	// Step 1: Convert images
	await processDirectory(IMAGE_ROOT);
	console.log('✨ Conversion complete.');

	// Step 2: Generate Manifest
	console.log('📝 Generating Manifest...');
	const manifest = scanDirForManifest(IMAGE_ROOT);

	// Sort categories alphabetically
	manifest.sort((a, b) => a.category.localeCompare(b.category));

	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2));
	console.log(`✅ Success! Manifest generated with ${manifest.length} categories.`);
}

run();
