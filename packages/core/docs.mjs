import {fileURLToPath} from 'node:url';

const components = fileURLToPath(new URL('./src/components/', import.meta.url));
const templates = fileURLToPath(new URL('../../docs/templates.md', import.meta.url));

console.log([
  'Syntrofic Vue component documentation',
  `Component guides and examples are in ${components}`,
  `Page templates are listed in ${templates}`,
  'The Playground has live component demos and searchable guides.',
].join('\n'));
