import {fileURLToPath} from 'node:url';

const core = '@astryxdesign/core';
const navMenuEntry = fileURLToPath(
  new URL('../../.reference/node_modules/@astryxdesign/core/dist/NavMenu/index.js', import.meta.url),
);

export function referenceComponentEntrypoints({dir, name}) {
  // NavMenu is shipped as an implementation detail of the navigation headings.
  if (dir === 'NavMenu') return [navMenuEntry];
  return [
    ...(dir !== name ? [core + '/' + dir] : []),
    core + '/' + name,
    core,
  ];
}
