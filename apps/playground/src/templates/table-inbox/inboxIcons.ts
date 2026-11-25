// Astryx CLI 0.7.17 mappings use Heroicons v2.2.0 (MIT; ../shared/LICENSE.heroicons).
import {defineComponent, h} from 'vue';
import {ComposeIcon, DeleteIcon, LinkIcon, RefreshIcon, UndoIcon, UsersIcon} from '../shared/templateIcons';

function glyph(name: string, nodes: [string, Record<string, string>][]) {
  return defineComponent({
    name,
    setup: () => () => h('svg', {
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
      width: '1em', height: '1em', 'aria-hidden': true, 'data-slot': 'icon',
    }, nodes.map(([tag, attrs]) => h(tag, attrs))),
  });
}

export const inboxIcons = {
  archive: glyph('InboxArchiveIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"}],
  ]),
  back: glyph('InboxBackIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"}],
  ]),
  attach: glyph('InboxAttachIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13"}],
  ]),
  close: glyph('InboxCloseIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M6 18 18 6M6 6l12 12"}],
  ]),
  emoji: glyph('InboxEmojiIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Z"}],
  ]),
  image: glyph('InboxImageIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"}],
  ]),
  inbox: glyph('InboxInboxIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z"}],
  ]),
  move: glyph('InboxMoveIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "m9 13.5 3 3m0 0 3-3m-3 3v-6m1.06-4.19-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"}],
  ]),
  send: glyph('InboxSendIcon', [
    ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"}],
  ]),
  compose: ComposeIcon,
  delete: DeleteIcon,
  link: LinkIcon,
  refresh: RefreshIcon,
  reply: UndoIcon,
  replyAll: UsersIcon,
};

export const ROW_ACTIONS = [
  {id: 'archive', label: 'Archive', icon: inboxIcons.archive},
  {id: 'move', label: 'Move to folder', icon: inboxIcons.move},
  {id: 'delete', label: 'Delete', icon: inboxIcons.delete},
  {id: 'reply', label: 'Reply', icon: inboxIcons.reply},
] as const;
export type InboxActionId = (typeof ROW_ACTIONS)[number]['id'];
export const THREAD_ACTIONS = ROW_ACTIONS.filter(({id}) => id !== 'reply');
export const NARROW_ROW_ACTIONS = ROW_ACTIONS.filter(({id}) => id === 'archive' || id === 'delete');
export const COMPOSER_TOOLS = [
  {id: 'attach', label: 'Attach files', icon: inboxIcons.attach},
  {id: 'link', label: 'Insert link', icon: inboxIcons.link},
  {id: 'image', label: 'Insert image', icon: inboxIcons.image},
  {id: 'emoji', label: 'Insert emoji', icon: inboxIcons.emoji},
];
