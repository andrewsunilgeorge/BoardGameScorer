import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf-8'));
const specPath = resolve(rootDir, 'docs/SPEC.md');

const spec = readFileSync(specPath, 'utf-8');
const updated = spec.replace(
  /^(> \*\*Status:\*\*\s+)v\d+\.\d+(?:\.\d+)?/m,
  `$1v${pkg.version}`,
);

if (updated === spec) {
  console.log(`docs/SPEC.md already at v${pkg.version} (or Status header not found).`);
} else {
  writeFileSync(specPath, updated, 'utf-8');
  console.log(`Synced docs/SPEC.md to v${pkg.version}`);
}
