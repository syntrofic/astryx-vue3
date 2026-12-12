import {fileURLToPath} from 'node:url';

const core = '@astryxdesign/core';
const navMenuEntry = fileURLToPath(
  new URL('../../.reference/node_modules/@astryxdesign/core/dist/NavMenu/index.js', import.meta.url),
);

export function referenceComponentEntrypoints({dir, name}) {
  // Drag and the promoted Core entries were introduced after the original baseline.
  if (['Icon', 'CommentPin', 'SelectableCardGroup', 'TransferList', 'Timestamp'].includes(dir)) {
    return [`@astryxdesign/core-next/${dir}`];
  }
  // NavMenu is shipped as an implementation detail of the navigation headings.
  if (dir === 'NavMenu') return [navMenuEntry];
  return [
    ...(dir !== name ? [core + '/' + dir] : []),
    core + '/' + name,
    core,
  ];
}
