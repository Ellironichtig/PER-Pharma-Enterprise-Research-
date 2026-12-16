import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:offline-data';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const PLATFORM_ROOT = fileURLToPath(new URL('.', import.meta.url));

const DATA_FILES = [
  'project.json',
  'company.json',
  'product.json',
  'process.json',
  'equipment.json',
  'quality.json',
  'market.json',
  'advantages.json',
  'visit.json',
  'sources.json',
] as const;

/**
 * Provide the research data as a virtual module for the offline single-file build.
 *
 * - Normal dev/build: exports `null`, so the app fetches the JSON copies as usual.
 * - Offline build: embeds the generated JSON copies (from platform/public/data)
 *   directly into the bundle, so the HTML works from file:// without fetch/CORS.
 *
 * The data copies are generated from the project root data/ by
 * tools/build_platform_data.py before the offline build runs.
 */
export function offlineDataPlugin(enabled: boolean): Plugin {
  return {
    name: 'platform-offline-data',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      if (!enabled) return 'export const offlineData = null;';

      const dataDir = path.join(PLATFORM_ROOT, 'public', 'data');
      const read = (file: string): unknown =>
        JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));

      const bundle = {
        manifest: read('manifest.json'),
        project: read('project.json'),
        company: read('company.json'),
        product: read('product.json'),
        process: read('process.json'),
        equipment: read('equipment.json'),
        quality: read('quality.json'),
        market: read('market.json'),
        advantages: read('advantages.json'),
        visit: read('visit.json'),
        sources: read('sources.json'),
      };

      // Escape "<" so embedded data can never terminate the inline <script>.
      const payload = JSON.stringify(bundle).replace(/</g, '\\u003c');
      return `export const offlineData = ${payload};`;
    },
  };
}
