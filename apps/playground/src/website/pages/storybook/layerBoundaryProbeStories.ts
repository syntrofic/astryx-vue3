// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Fragment, h, ref, type VNode} from 'vue';
import {DecoratorNode, type NodeKey} from 'lexical';
import {RichTextEditor} from '@syntrofic/richtext';
import {Button, Popover, Tooltip} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {story} from './layerStoryHelpers';

class BoundaryControlsNode extends DecoratorNode<VNode> {
  static override getType() {return 'boundary-controls';}
  static override clone(node: BoundaryControlsNode) {return new BoundaryControlsNode(node.__key);}
  static override importJSON() {return new BoundaryControlsNode();}
  constructor(key?: NodeKey) {super(key);}
  override isInline() {return false;}
  override createDOM() {
    const element = document.createElement('div');
    element.contentEditable = 'false';
    return element;
  }
  override updateDOM() {return false;}
  override decorate() {
    return h(Fragment, [
      h(Popover, {label: 'Outer'}, {
        default: () => h(Button, {label: 'Open outer'}),
        content: () => h('span', [
          h(Popover, {label: 'Inner'}, {
            default: () => h(Button, {label: 'Open inner'}),
            content: () => [h(Button, {label: 'Inner first'}), h(Button, {label: 'Inner second'})],
          }),
        ]),
      }),
      h('span', [h(Tooltip, {content: 'Direction hint', isOpen: true}, {
        default: () => h(Button, {label: 'Direction trigger'}),
      })]),
    ]);
  }
}
const nodes = [BoundaryControlsNode];
const state = JSON.stringify({root: {
  type: 'root', version: 1, direction: null, format: '', indent: 0,
  children: [{type: 'boundary-controls', version: 1}],
}});

function nested(name: string, play?: Fixture['play']) {
  return story(name, () => () => h(RichTextEditor, {label: 'Popup editor', nodes, defaultValue: state}), {play});
}
function direction(name: string, play?: Fixture['play']) {
  return story(name, () => {
    const dir = ref<'rtl' | 'ltr'>('rtl');
    return () => h('div', [
      h(Button, {label: 'Change direction', onClick: () => {dir.value = 'ltr';}}),
      h(RichTextEditor, {label: 'Direction editor', nodes, defaultValue: state, dir: dir.value}),
    ]);
  }, {play});
}
function byName(root: HTMLElement, selector: string, name: string) {
  return [...root.querySelectorAll<HTMLElement>(selector)].find(element =>
    element.getClientRects().length > 0 &&
    !element.closest('[hidden], [aria-hidden="true"], [inert]') &&
    (element.getAttribute('aria-label') || element.textContent?.trim()) === name);
}

async function until<T>(canvas: HTMLElement, signal: AbortSignal, what: string, read: () => T | undefined) {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('The editor layer replay requires a browser window.');
  const deadline = view.performance.now() + 2200;
  while (true) {
    signal.throwIfAborted();
    const value = read();
    if (value !== undefined) return value;
    if (view.performance.now() >= deadline) throw new Error(what);
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
}

const nestedPlay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const outerTrigger = await until(canvas, signal, 'Open outer trigger did not mount.', () =>
    byName(canvas, 'button', 'Open outer'));
  outerTrigger.click();
  const innerTrigger = await until(canvas, signal, 'Open inner trigger did not mount in the Outer dialog.', () => {
    const outer = byName(canvas, '[role="dialog"]', 'Outer');
    return outer && byName(outer, 'button', 'Open inner');
  });
  innerTrigger.click();
  await until(canvas, signal, 'The Outer dialog does not contain the Inner dialog.', () => {
    const outer = byName(canvas, '[role="dialog"]', 'Outer');
    const inner = byName(canvas, '[role="dialog"]', 'Inner');
    return inner && outer?.contains(inner) ? inner : undefined;
  });
};
const directionPlay: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('The editor direction replay requires a browser window.');
  const tooltip = await until(canvas, signal, 'Direction hint tooltip did not mount.', () =>
    byName(canvas, '[role="tooltip"]', 'Direction hint'));
  const whenDirectionIs = (direction: 'rtl' | 'ltr') =>
    tooltip.isConnected && view.getComputedStyle(tooltip).direction === direction ? tooltip : undefined;
  await until(canvas, signal, 'Direction hint did not start in RTL.', () => whenDirectionIs('rtl'));
  const change = await until(canvas, signal, 'Change direction trigger did not mount.', () =>
    byName(canvas, 'button', 'Change direction'));
  change.click();
  await until(canvas, signal, 'The existing Direction hint did not update to LTR.', () => whenDirectionIs('ltr'));
};

export default [
  nested('BoundaryNestedFocus'), direction('BoundaryLiveDirection'),
  nested('BoundaryNestedFocusGuard', nestedPlay), direction('BoundaryLiveDirectionGuard', directionPlay),
];
