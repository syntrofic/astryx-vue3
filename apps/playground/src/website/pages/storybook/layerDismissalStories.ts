// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Layer Dismissal in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, onBeforeUnmount, ref, type CSSProperties, type Ref, type VNode, type VNodeChild} from 'vue';
import {
  BottomSheet, Button, ClickableCard, Dialog, DialogHeader, DropdownMenu, DropdownMenuItem,
  HoverCard, HStack, InfoTip, Layout, LayoutContent, LayoutFooter, Lightbox, MobileNav,
  MoreMenu, Popover, TextInput, Tooltip, VStack, type DialogPurpose,
} from '@syntrofic/core';
import canyon from './layerDismissalAssets/sample-canyon-1200x800.svg?url';
import {message, story} from './layerStoryHelpers';
import type {Fixture} from './storyCatalog';
import './layerDismissalStory.css';

type Toggle = Ref<boolean>;
const inFlow: CSSProperties = {position: 'static', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', margin: 0, padding: '16px'};
function set(state: Toggle) {return (value: boolean) => {state.value = value;};}
function button(label: string, onClick?: () => void, variant: 'primary' | 'secondary' | 'ghost' = 'secondary') {
  return h(Button, {label, variant, onClick});
}
function openButton(label: string, state: Toggle, variant?: 'primary' | 'secondary') {
  return button(label, () => {state.value = true;}, variant);
}
function stack(content: VNodeChild, gap: 2 | 3 = 3) {
  return h(VStack, {gap}, {default: () => content});
}
function scene(...content: VNode[]) {
  return stack(content);
}
type ModalOptions = {subtitle?: string; label?: string; width?: number; purpose?: DialogPurpose; footer?: VNodeChild; hidesClose?: boolean};
function modal(state: Toggle, title: string, content: () => VNodeChild, options: ModalOptions = {}) {
  const close = set(state);
  return h(Dialog, {
    isOpen: state.value, onOpenChange: close, width: options.width ?? 520, purpose: options.purpose,
    'aria-label': options.label ?? title,
  }, {default: () => h(Layout, null, {
    header: () => h(DialogHeader, {title, subtitle: options.subtitle,
      onOpenChange: options.hidesClose || options.purpose === 'required' ? undefined : close}),
    content: () => h(LayoutContent, null, {default: content}),
    footer: options.footer == null ? undefined : () => h(LayoutFooter, null, {default: () => options.footer}),
  })});
}
function pop(label: string, content: () => VNodeChild, options: Record<string, unknown> = {}) {
  return h(Popover, options, {default: () => button(label, undefined, 'primary'), content});
}
function tip(label: string, content: string, options: Record<string, unknown> = {}) {
  return h(Tooltip, {content, ...options}, {default: () => button(label)});
}
function choices(required: Toggle) {
  const close = () => {required.value = false;};
  return h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [button('Decline', close), button('Accept', close, 'primary')]});
}
function lightbox(state: Toggle) {
  return h(Lightbox, {isOpen: state.value, onOpenChange: set(state), media: {src: canyon, alt: 'A river through a canyon'}});
}
function navigation(state: Toggle) {
  return h(MobileNav, {isOpen: state.value, onOpenChange: set(state), header: 'Navigation'}, {
    default: () => message('Escape closes this drawer only.'),
  });
}

function nestedModal(name: string, deep = false) {
  return story(name, () => {
    const outer = ref(false);
    const inner = ref(false);
    return () => scene(openButton('Open outer modal', outer), modal(outer, 'Outer modal', () => [
      stack([message(deep ? 'Open the inner modal, then open its popover.' : 'Open the inner modal, then press Escape. The inner one closes and this one stays.'), openButton('Open inner modal', inner, 'primary')]),
      modal(inner, 'Inner modal', () => deep ? [pop('Open popover', () => message('Deepest layer'))] : message('Escape closes this one only.'), {width: 380}),
    ], {subtitle: deep ? undefined : 'Press Escape once — only the layer on top should close'}));
  });
}
function modalContent(name: string, title: string, content: () => VNodeChild, options: ModalOptions = {}) {
  return story(name, () => {
    const open = ref(false);
    return () => scene(openButton('Open modal', open), modal(open, title, content, options));
  });
}
function requiredChild(name: string, title: string, childLabel: string, child: (state: Toggle) => VNode) {
  return story(name, () => {
    const required = ref(false);
    const active = ref(false);
    return () => scene(openButton('Open required dialog', required), modal(required, title, () => [
      stack([message('Open the layer above this required dialog, then press Escape.'), openButton(childLabel, active, 'primary')]),
      child(active),
    ], {label: 'Required dialog', purpose: 'required', footer: choices(required)}));
  });
}

function hover(label: string, content: () => VNodeChild, options: Record<string, unknown> = {}) {
  return h(HoverCard, options, {default: () => button(label), content});
}
// From the pinned Layer anchorReadiness browser scenarios. The delayed anchor
// needs a time deadline, as 90 frames could elapse before its 1.5s reveal.
type AnchorReplayCase = {anchor: string; content: string; textAnchor?: boolean; checkTopLayer?: boolean};
const anchorReplayCases: Readonly<Partial<Record<string, AnchorReplayCase>>> = {
  StuckHoverCardInModal: {anchor: 'Card trigger', content: 'Stuck card'},
  PinnedTooltipInModal: {anchor: 'Tip trigger', content: 'Pinned tip'},
  TextOnlyTriggerInModal: {anchor: 'Text-only trigger', content: 'Still anchors', textAnchor: true},
  DelayedTriggerLayoutInModal: {anchor: 'Late trigger', content: 'Anchors once ready'},
  PinnedPopoverInModal: {anchor: 'Popover trigger', content: 'Pinned popover', checkTopLayer: true},
};

function anchorReadinessReplay(example: AnchorReplayCase): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view) throw new Error('Anchor readiness requires a browser window');
    function visible(element: HTMLElement) {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && view!.getComputedStyle(element).visibility === 'visible';
    }
    function namedButton(root: ParentNode, label: string) {
      return Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(button =>
        (button.getAttribute('aria-label') ?? button.textContent?.trim()) === label && visible(button));
    }
    function text(root: ParentNode, value: string) {
      return Array.from(root.querySelectorAll<HTMLElement>('span, p, div'))
        .find(element => element.childElementCount === 0 && element.textContent?.trim() === value && visible(element));
    }
    async function ready<T>(read: () => T | undefined, missing: string): Promise<T> {
      const deadline = view!.performance.now() + 3000;
      while (true) {
        signal.throwIfAborted();
        const value = read();
        if (value !== undefined) return value;
        if (view!.performance.now() >= deadline) throw new Error(missing);
        await new Promise<void>(resolve => view!.requestAnimationFrame(() => resolve()));
      }
    }
    const open = await ready(() => namedButton(canvas, 'Open modal'), 'The modal opener did not render');
    open.click();
    const layerContent = await ready(() => text(doc.body, example.content), `The layer "${example.content}" did not become visible`);
    const anchor = await ready(() => example.textAnchor ? text(canvas, example.anchor) : namedButton(canvas, example.anchor),
      `The trigger "${example.anchor}" did not gain a layout box`);
    const contentRect = layerContent.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const dx = Math.max(0, contentRect.left - anchorRect.right, anchorRect.left - contentRect.right);
    const dy = Math.max(0, contentRect.top - anchorRect.bottom, anchorRect.top - contentRect.bottom);
    if (Math.hypot(dx, dy) >= 60) throw new Error(`"${example.content}" opened away from its trigger`);
    if (example.checkTopLayer) {
      const hit = doc.elementFromPoint(
        contentRect.left + contentRect.width / 2,
        contentRect.top + contentRect.height / 2,
      );
      if (!hit || !layerContent.contains(hit)) throw new Error('The modal painted over its popover');
    }
  };
}

function pinned(name: string, mode: 'card' | 'stuck' | 'tip' | 'popover' | 'text' | 'late') {
  const replay = anchorReplayCases[name];
  return story(name, () => {
    const open = ref(false);
    const layer = ref(false);
    const ready = ref(false);
    const requests = ref(0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(timer));
    const title = {
      card: 'Modal with a pinned hover card', stuck: 'Modal with a stuck hover card',
      tip: 'Modal with a pinned tooltip', popover: 'Modal with a pinned popover',
      text: 'Modal with a text-only pinned tooltip', late: 'Modal with a delayed-layout tooltip trigger',
    }[mode];
    const start = () => {
      clearTimeout(timer);
      requests.value = 0;
      ready.value = false;
      layer.value = true;
      open.value = true;
      if (mode === 'late') timer = setTimeout(() => {ready.value = true;}, 1500);
    };
    const change = (value: boolean) => {
      requests.value += 1;
      if (mode !== 'stuck') layer.value = value;
    };
    function content() {
      const controlled = {isOpen: mode === 'stuck' || layer.value, onOpenChange: change};
      if (mode === 'card' || mode === 'stuck') return stack([
        hover('Card trigger', () => mode === 'stuck' ? message('Stuck card') : stack([message('Pinned card'), button('Card action')], 2), controlled),
        message(`close requests: ${requests.value}`),
      ], 2);
      if (mode === 'tip') return stack([tip('Tip trigger', 'Pinned tip', controlled), message(`close requests: ${requests.value}`)], 2);
      if (mode === 'popover') return pop('Popover trigger', () => message('Pinned popover'), controlled);
      if (mode === 'text') return h(Tooltip, {...controlled, content: 'Still anchors'}, {default: () => 'Text-only trigger'});
      return h(Tooltip, {...controlled, content: 'Anchors once ready'}, {default: () =>
        h(Button, {label: 'Late trigger', variant: 'secondary', style: ready.value ? undefined : {display: 'none'}}),
      });
    }
    return () => scene(button('Open modal', start), modal(open, title, content, {
      subtitle: mode === 'stuck' ? 'The app pins the card and ignores onOpenChange — Escape closes nothing'
        : mode === 'card' ? 'The app holds the card open — Escape asks it to close, and this app agrees'
        : mode === 'tip' ? 'The app holds the tip open — Escape asks it to close, and this app agrees' : undefined,
    }));
  }, {play: replay ? anchorReadinessReplay(replay) : undefined});
}

function field(label: string, state: Ref<string>) {
  return h(TextInput, {label, value: state.value, 'onUpdate:value': (value: string) => {state.value = value;}});
}
const DetailsFields = defineComponent({
  setup() {
    const hidden = ref('');
    const name = ref('');
    const note = ref('');
    return () => stack([h('dialog', [field('Hidden field', hidden)]), field('Name', name), field('Note', note)], 2);
  },
});

const stories: readonly Fixture[] = [
  nestedModal('ModalInModal'),
  modalContent('PopoverInModal', 'Modal with a popover', () => stack([
    message('Open the popover, then press Escape: the popover closes and this modal stays open.'),
    pop('Open popover', () => stack([message('Popover content'), message('Escape closes just this.', 'supporting')], 2)),
  ]), {label: 'Modal hosting a popover'}),
  modalContent('HoverTipInModal', 'Modal with a hover tip', () => stack([
    message('Hover the button and press Escape once. The modal stays open.'),
    tip('Hover me', 'A hover tip — Escape hides just this'),
  ]), {label: 'Modal hosting a hover tip'}),
  story('RequiredModalBlocksEscape', () => {
    const host = ref(false);
    const required = ref(false);
    return () => scene(openButton('Open host modal', host), modal(host, 'Host modal', () => [
      stack([message('Open the required dialog. Escape must not dismiss the host while the required dialog is open.'),
        openButton('Open required dialog', required, 'primary')]),
      modal(required, 'Choose an option', () => message('Choose an option to close this required dialog.'), {
        purpose: 'required', label: 'Required dialog', width: 380, footer: choices(required),
      }),
    ]));
  }),
  requiredChild('RequiredModalWithLightbox', 'Confirm your evidence', 'View photo', lightbox),
  requiredChild('RequiredModalWithMobileNav', 'Confirm your choice', 'Open navigation', navigation),
  story('LightboxAlone', () => {
    const open = ref(false);
    return () => scene(openButton('View photo', open), lightbox(open));
  }),
  story('MobileNavAlone', () => {
    const open = ref(false);
    return () => scene(openButton('Open navigation', open), navigation(open));
  }),
  story('SheetWithHoverTip', () => {
    const open = ref(false);
    return () => scene(openButton('Open sheet', open), h(BottomSheet, {
      isOpen: open.value, onOpenChange: set(open), hasScrim: false, label: 'Details', height: 'hug', padding: 0,
    }, {default: () => h('div', {style: {padding: '24px'}}, [stack([
      message('Hover the button to show the tip, then press Escape. The first press closes only the tip; the next press closes the sheet.'),
      tip('Hover me', 'A hover tip, showing'),
    ])])}));
  }),
  nestedModal('ThreeDeep', true),
  story('PurposeFlipsWhileOpen', () => {
    const first = ref(false);
    const second = ref(false);
    const required = ref(false);
    return () => scene(button('Open first modal', () => {required.value = false; first.value = true;}), modal(first, 'First modal', () => [
      stack([message('Open the second dialog and make the first required.'), openButton('Open second modal', second, 'primary')]),
      modal(second, 'Second modal', () => [
        stack([message('Change the first modal’s purpose while both dialogs are open.'),
          button('Make first required', () => {required.value = true;}, 'primary')]),
      ], {width: 380}),
    ], {purpose: required.value ? 'required' : 'info', hidesClose: true, footer: button('Done', () => {first.value = false;}, 'primary')}));
  }),
  modalContent('InfoTipInModal', 'Modal with an info tip', () => h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
    message('Details'), h(InfoTip, {content: 'An info tip — Escape hides just this'}),
  ]}), {subtitle: 'Focus or hover the info button, then press Escape once'}),
  modalContent('HoverCardInModal', 'Modal with a hover card', () => hover('Hover me', () => stack([
    message('Hover card content'), button('Card action'),
  ], 2)), {subtitle: 'Hover the trigger, Tab into the card, then press Escape once'}),
  pinned('PinnedHoverCardInModal', 'card'),
  pinned('StuckHoverCardInModal', 'stuck'),
  pinned('PinnedTooltipInModal', 'tip'),
  story('PressInsideLayer', () => {
    const activations = ref(0);
    const selections = ref(0);
    return () => stack([
      h(ClickableCard, {label: 'Project Atlas', onClick: () => {activations.value += 1;}}, {
        default: () => h(HStack, {gap: 2}, {default: () => [
          message('Project Atlas'),
          h(MoreMenu, {items: [{label: 'Rename', onClick: () => {selections.value += 1;}}]}),
          pop('Details', () => message('Owned by the design team.'), {label: 'Details'}),
        ]}),
      }),
      message(`Card activations: ${activations.value} · Menu choices: ${selections.value}`),
    ]);
  }),
  pinned('TextOnlyTriggerInModal', 'text'),
  pinned('DelayedTriggerLayoutInModal', 'late'),
  story('ContinuouslyAnimatingTrigger', () => {
    const open = ref(true);
    return () => h('div', {class: 'layer-dismissal-story-pulse'}, [
      tip('Pulsing trigger', 'Still opens', {isOpen: open.value, onOpenChange: set(open)}),
    ]);
  }),
  story('LayersInClosedInFlowDialog', () => {
    const note = ref('');
    return () => h('dialog', {style: inFlow}, [
      message('A closed dialog the page shows in flow'),
      pop('Open in-flow popover', () => stack([message('In-flow popover'), field('In-flow note', note)], 2)),
      tip('In-flow tip trigger', 'In-flow tip'),
    ]);
  }),
  story('LayerAfterInlineExpandInClosedDialog', () => {
    const expanded = ref(false);
    return () => h('dialog', {style: inFlow}, [
      button(expanded.value ? 'Collapse card' : 'Expand card', () => {expanded.value = !expanded.value;}),
      expanded.value ? pop('Pin', () => message('Pinned to the card')) : null,
    ]);
  }),
  pinned('PinnedPopoverInModal', 'popover'),
  story('PinnedPopoverInHiddenClosedDialog', () => {
    const shown = ref(false);
    const layer = ref(true);
    return () => scene(button('Show the dialog in flow', () => {shown.value = true;}),
      h('dialog', {style: shown.value ? inFlow : {...inFlow, display: 'none'}}, [
        pop('Hidden dialog trigger', () => message('Waits for a box'), {isOpen: layer.value, onOpenChange: set(layer)}),
      ]));
  }),
  story('FocusInClosedInFlowDialog', () => {
    const opened = ref(false);
    const filter = ref('');
    return () => h('dialog', {style: inFlow}, [
      pop('Edit details', () => h(DetailsFields)),
      h(DropdownMenu, {button: {label: 'Labels'}}, {
        header: () => field('Filter labels', filter),
        footer: () => button('Create label', () => {}, 'ghost'),
        default: () => [
          h(DropdownMenuItem, {label: 'Bug', onClick: () => {}}),
          h(DropdownMenuItem, {label: 'Design', onClick: () => {}}),
        ],
      }),
      openButton('Open dialog', opened),
      modal(opened, 'Dialog with a popover', () => pop('Edit in dialog', () => h(DetailsFields))),
    ]);
  }),
];

export default stories;
