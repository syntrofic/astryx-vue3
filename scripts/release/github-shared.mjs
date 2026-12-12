import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
export const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
export const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');

export const integrations = ['lab', 'charts', 'richtext', 'vega'];
export const themes = ['butter', 'chocolate', 'gothic', 'matcha', 'neutral', 'stone', 'y2k'];
export const modules = ['core', 'cli', ...integrations, ...themes.map(slug => `theme-${slug}`)];
export const version = readJson(join(root, 'packages/core/package.json')).version;
if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version)) throw new Error('Invalid Core version');
export const folder = 'astryx-vue3';
export const output = join(root, 'dist/github');
export const archive = `${folder}-v${version}.tar.gz`;
