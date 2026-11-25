// Determine the accessibility audit scope for a checked-out pull request.
import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {isStoryCanvasSource, storyDirectory} from './a11y-story-paths.mjs';

const [base, output] = process.argv.slice(2);
if (base === undefined || !output || (base && !/^[\da-f]{40}$/.test(base))) {
  throw new Error('Usage: node scripts/parity/a11y-ci-scope.mjs <base-sha-or-empty> <changed-stories-file>');
}

const sourcePrefixes = ['apps/playground/', 'packages/', 'docs/specs/', 'scripts/parity/'];
const sourceFiles = new Set([
  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json',
  '.github/workflows/storybook-accessibility.yml', '.github/a11y-baseline.json',
]);
const paths = base ? execFileSync('git', ['diff', '--name-only', '-z', '--no-renames', base, 'HEAD'],
  {encoding: 'utf8', maxBuffer: 20 * 1024 * 1024}).split('\0').filter(Boolean) : [];
const affected = paths.filter(file => sourceFiles.has(file) || sourcePrefixes.some(prefix => file.startsWith(prefix)));

let scope = 'full';
if (base && affected.length === 0) scope = 'none';
else if (base && affected.every(file => file.startsWith(`${storyDirectory}/`) && !isStoryCanvasSource(file) &&
    !/[\r\n]/.test(file) && file.trim() === file)) {
  scope = 'stories';
}

mkdirSync(dirname(output), {recursive: true});
writeFileSync(output, scope === 'stories' ? `${affected.join('\n')}\n` : '');
console.log(`scope=${scope}`);
console.log(`shards=${scope === 'full' ? '[1,2,3,4,5,6]' : '[1]'}`);
