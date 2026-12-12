import {fileURLToPath} from 'node:url';

const core = '@astryxdesign/core';
const navMenuEntry = fileURLToPath(
  new URL('../../.reference/node_modules/@astryxdesign/core/dist/NavMenu/index.js', import.meta.url),
);

export function referenceComponentEntrypoints({dir, name}) {
  // These fixtures exercise the corresponding 0.7.23 Core entry points.
  if (name === 'ChatSendButton' || name === 'ChatComposer') return ['@astryxdesign/core-next/Chat'];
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
