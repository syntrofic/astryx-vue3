// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, Teleport, type Component, type PropType, type VNode} from 'vue';
import {buildEditorFromExtensions} from '@lexical/extension';
import {registerRichText} from '@lexical/rich-text';
import {
  $createNodeSelection, $getNearestNodeFromDOMNode, $getSelection, $isNodeSelection,
  $setSelection, DecoratorNode, defineExtension, getNearestEditorFromDOMNode, mergeRegister,
  type EditorConfig, type LexicalEditor, type NodeKey, type SerializedLexicalNode,
} from 'lexical';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {RichTextEditor} from '@syntrofic/richtext';
import type {Fixture} from './storyCatalog';
import {button, tooltipStory as story} from './tooltipStoryHelpers';

const image = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect width="240" height="120" fill="silver"/><path d="M0 120 80 30 140 90 180 50 240 120" fill="gray"/></svg>',
)}`;
const deselectText = 'Click this text to deselect the image.';

const ImageControls = defineComponent({
  props: {
    editor: {type: Object as PropType<LexicalEditor>, required: true},
    nodeKey: {type: String, required: true},
  },
  setup({editor, nodeKey}) {
    const selected = ref(false);
    function updateSelection() {
      const selection = $getSelection();
      selected.value = $isNodeSelection(selection) && selection.has(nodeKey);
    }
    editor.getEditorState().read(updateSelection);
    const unregister = editor.registerUpdateListener(({editorState}) => {
      editorState.read(updateSelection);
    });
    onBeforeUnmount(unregister);

    function select() {
      editor.update(() => {
        const selection = $createNodeSelection();
        selection.add(nodeKey);
        $setSelection(selection);
      });
    }

    return () => h('span', [
      h('img', {src: image, alt: 'Selectable landscape', width: 240, height: 120, onClick: select}),
      selected.value ? h('span', [
        button('Smaller', {size: 'sm', tooltip: 'Narrow it'}),
        button('Larger', {size: 'sm', tooltip: 'Widen it'}),
      ]) : null,
    ]);
  },
});

class TooltipImageNode extends DecoratorNode<VNode> {
  static override getType() { return 'tooltip-image'; }
  static override clone(node: TooltipImageNode) { return new TooltipImageNode(node.getKey()); }
  static override importJSON() { return new TooltipImageNode(); }

  constructor(key?: NodeKey) { super(key); }

  override createDOM(_config: EditorConfig, editor: LexicalEditor) {
    const element = (editor.getRootElement()?.ownerDocument ?? document).createElement('span');
    element.contentEditable = 'false';
    return element;
  }

  override updateDOM() { return false; }

  override exportJSON(): SerializedLexicalNode {
    return {...super.exportJSON(), type: 'tooltip-image', version: 1};
  }

  override decorate(editor: LexicalEditor) {
    return h(ImageControls, {editor, nodeKey: this.getKey()});
  }
}

const elementDefaults = {version: 1, direction: null, format: '', indent: 0};
const initialDocument = JSON.stringify({
  root: {
    ...elementDefaults,
    type: 'root',
    children: [
      {
        ...elementDefaults,
        type: 'paragraph',
        children: [{type: 'text', version: 1, text: deselectText, detail: 0, format: 0, mode: 'normal', style: ''}],
      },
      {
        ...elementDefaults,
        type: 'paragraph',
        children: [{type: 'tooltip-image', version: 1}],
      },
    ],
  },
});
const nodes = [TooltipImageNode];

const LexicalDecoratorEditor = defineComponent({
  props: {readOnly: Boolean},
  setup(props) {
    const root = shallowRef<HTMLDivElement>();
    const portals = shallowRef<VNode[]>([]);
    const editor = buildEditorFromExtensions(defineExtension({
      name: 'TooltipDecorator',
      namespace: 'TooltipDecorator',
      editable: !props.readOnly,
      nodes,
      $initialEditorState: initialDocument,
      onError(error) { throw error; },
    }));

    function draw(decorators: Record<string, VNode>) {
      portals.value = Object.entries(decorators).flatMap(([key, content]) => {
        const target = editor.getElementByKey(key);
        return target ? [h(Teleport as unknown as Component, {to: target, key}, [content])] : [];
      });
    }

    const unregister = mergeRegister(
      registerRichText(editor),
      editor.registerDecoratorListener(draw),
      editor.registerRootListener(() => draw(editor.getDecorators<VNode>())),
    );
    onMounted(() => editor.setRootElement(root.value ?? null));
    onBeforeUnmount(() => {
      unregister();
      editor.setRootElement(null);
      editor.dispose();
    });

    return () => h('section', [
      h('div', {
        ref: root,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Image editor',
        'aria-readonly': props.readOnly || undefined,
        contenteditable: !props.readOnly,
        'data-astryx-layer-portal-boundary': 'external',
      }),
      ...portals.value,
    ]);
  },
});

function fixture(name: string, readOnly = false, integrated = false, play?: Fixture['play']): Fixture {
  return story(name, () => {
    const mounted = ref(true);

    function toggle() {
      mounted.value = !mounted.value;
    }

    return () => h(VStack, {gap: 4}, {default: () => [
      h(Text, {}, {default: () => 'Select the image, hover a control, then click the editor text.'}),
      h(HStack, {gap: 2}, {default: () => [
        button('Toggle editor', {onClick: toggle}),
        button('Outside control', {tooltip: 'Outside the editor'}),
      ]}),
      mounted.value
        ? integrated
          ? h(RichTextEditor, {label: 'Image editor', nodes, defaultValue: initialDocument, isReadOnly: readOnly})
          : h(LexicalDecoratorEditor, {readOnly})
        : null,
    ]});
  }, {play});
}

async function waitFor<T>(canvas: HTMLElement, signal: AbortSignal, read: () => T | undefined): Promise<T> {
  const view = canvas.ownerDocument.defaultView;
  for (let frame = 0; frame < 120; frame++) {
    if (signal.aborted) throw signal.reason;
    const value = read();
    if (value !== undefined) return value;
    if (!view) break;
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
  throw new Error('Tooltip decorator interaction timed out');
}

function findButton(canvas: HTMLElement, label: string) {
  return Array.from(canvas.querySelectorAll('button')).find(
    node => node.getAttribute('aria-label') === label || node.textContent?.trim() === label,
  );
}

function unmountDecorator(readOnly: boolean): Fixture['play'] {
  return async (canvas, signal) => {
    const document = canvas.ownerDocument;
    const view = document.defaultView;
    if (!view) return;
    const landscape = await waitFor(canvas, signal, () =>
      canvas.querySelector<HTMLImageElement>('img[alt="Selectable landscape"]') ?? undefined,
    );
    landscape.click();
    const control = await waitFor(canvas, signal, () => findButton(canvas, 'Smaller'));
    // The same ID moves from the initial hidden description to the content
    // inside the tooltip. Capture it before hover to check both transitions.
    const descriptionId = await waitFor(canvas, signal, () => {
      const id = control.getAttribute('aria-describedby');
      return id && document.getElementById(id) ? id : undefined;
    });
    const rect = control.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) throw new Error('The tooltip trigger is not visible');
    const coordinates = {clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2};
    const pointer = {...coordinates, pointerType: 'mouse', isPrimary: true, pointerId: 1};
    control.dispatchEvent(new view.PointerEvent('pointerover', {...pointer, bubbles: true}));
    control.dispatchEvent(new view.PointerEvent('pointerenter', pointer));
    control.dispatchEvent(new view.MouseEvent('mouseover', {...coordinates, bubbles: true}));
    control.dispatchEvent(new view.MouseEvent('mouseenter', coordinates));
    const layer = await waitFor(canvas, signal, () => {
      const tooltip = document.getElementById(descriptionId)?.closest('[role="tooltip"]');
      if (!tooltip || control.getAttribute('aria-describedby') !== descriptionId) return;
      const host = tooltip.closest('[popover]') ?? tooltip;
      const isOpen = view.CSS.supports('selector(:popover-open)')
        ? host.matches(':popover-open')
        : host.getClientRects().length > 0;
      return isOpen ? tooltip : undefined;
    });
    if (layer.textContent?.trim() !== 'Narrow it') {
      throw new Error('The Smaller control did not open its own tooltip');
    }
    const tooltipId = layer.id;
    const target = readOnly ? findButton(canvas, 'Toggle editor')
      : Array.from(canvas.querySelectorAll('p')).find(node => node.textContent === deselectText);
    if (!target) throw new Error('Tooltip decorator story is missing its dismiss action');
    if (!readOnly) {
      const editor = getNearestEditorFromDOMNode(target);
      if (!editor) throw new Error('Tooltip decorator selection must use the Lexical editor');
      // A synthetic click has no native caret placement.
      editor.update(() => $getNearestNodeFromDOMNode(target)?.selectStart());
    }
    target.click();
    await waitFor(canvas, signal, () =>
      !findButton(canvas, 'Smaller') && !layer.isConnected &&
        !document.getElementById(tooltipId) && !document.getElementById(descriptionId)
        ? true : undefined,
    );
  };
}

const fixtures: readonly Fixture[] = [
  fixture('DecoratorSelection'),
  fixture('DecoratorReadOnly', true),
  fixture('IntegratedEditor', false, true),
  fixture('IntegratedReadOnly', true, true),
  fixture('DecoratorUnmount', false, false, unmountDecorator(false)),
  fixture('DecoratorReadOnlyUnmount', true, false, unmountDecorator(true)),
];

export default fixtures;
