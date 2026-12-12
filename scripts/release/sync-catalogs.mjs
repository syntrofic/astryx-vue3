// The generated runtime catalogs and list formatter contain only data and native Intl code.
import {readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = join(root, '.reference/node_modules/@astryxdesign/core/src/i18n');
const target = join(root, 'packages/core/src/i18n');
const check = process.argv.includes('--check');
let files = 0;
function copy(file) {
  const data = readFileSync(join(source, file), 'utf8');
  const dest = join(target, file);
  files++;
  if (existsSync(dest) && readFileSync(dest, 'utf8') === data) return;
  if (check) throw new Error('Outdated catalog or formatter ' + file);
  mkdirSync(dirname(dest), {recursive: true});
  writeFileSync(dest, data);
}

for (const dir of ['generated-english', 'generated-locales']) {
  for (const path of readdirSync(join(source, dir), {recursive: true})) {
    if (path.endsWith('.generated.ts')) copy(join(dir, path));
  }
}
copy('listFormat.ts');
console.log('Aligned upstream locale files', files);
