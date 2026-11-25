// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, isVNode, onMounted, provide, type Component, type InjectionKey, type VNodeChild} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Link} from '@syntrofic/core/Link';
import {Heading, Text} from '@syntrofic/core/Text';
import {
  Toast, TOAST_CONTEXT_KEY, type ToastContent, type ToastContentRenderProps,
  type ToastContextValue, type ToastDismissFn, type ToastOptions, type ToastType,
} from '@syntrofic/core/Toast';
import {Theme, defineTheme, useTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {button, stack, story, useManagedToast, viewport} from './toastStoryHelpers';
import {mobileStories} from './toastStoryMobile';
import {overlayStories} from './toastStoryOverlays';

function findButton(root: ParentNode, label: string) {
  return Array.from(root.querySelectorAll('button')).find(button =>
    (button.getAttribute('aria-label') ?? button.textContent?.trim()) === label,
  );
}

const playDismissLast: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const trigger = await waitForStoryElement(canvas, signal, () => findButton(canvas, 'Trigger error'));
  trigger.click();
  const card = await waitForStoryElement(canvas, signal, () => {
    const toast = canvas.ownerDocument.querySelector<HTMLElement>('.astryx-toast');
    return toast?.getClientRects().length ? toast : undefined;
  });
  const viewport = card.closest<HTMLElement>('.astryx-toast__viewport');
  const dismiss = findButton(card, 'Dismiss notification');
  if (!viewport || !dismiss) throw new Error('Expected the toast viewport and its dismiss action');
  dismiss.click();
  await waitForStoryElement(canvas, signal, () =>
    !card.isConnected && viewport.getClientRects().length === 0 ? viewport : undefined,
  );
};

const playCustomAnnouncement: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const trigger = await waitForStoryElement(canvas, signal, () => findButton(canvas, 'Two lines'));
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a document for the toast announcement');
  const announced = new Set<string>();
  const observer = new view.MutationObserver(() => {
    for (const region of doc.querySelectorAll(
      '[data-astryx-live-region="polite"], [data-astryx-modal-live-region="polite"]',
    )) {
      const words = region.textContent?.trim();
      if (words) announced.add(words);
    }
  });
  observer.observe(doc, {childList: true, characterData: true, subtree: true});
  try {
    trigger.click();
    await waitForStoryElement(canvas, signal, () => {
      const toast = doc.querySelector<HTMLElement>('.astryx-toast');
      return toast?.getClientRects().length ? toast : undefined;
    });
    await waitForStoryElement(canvas, signal, () =>
      announced.has('Upload complete 3 files uploaded') ? announced : undefined,
    );
    if (Array.from(announced).some(words => words.includes('Dismiss custom toast'))) {
      throw new Error('The toast announcement included its dismiss action');
    }
  } finally {
    observer.disconnect();
  }
};

const saved = 'Your changes have been saved.';
const server = 'Could not reach the server.';
const noop = () => {};
const staticProps = {isAutoHide: false, autoHideDuration: 5000, onDismiss: noop};

const brandTheme = defineTheme({
  name: 'toast-brand-demo',
  components: {
    toast: {
      base: {
        backgroundColor: '#FFF4D6', borderRadius: 'var(--radius-full)',
        paddingInline: 'var(--spacing-6)', boxShadow: 'var(--shadow-high)', fontFamily: 'var(--font-family-code)',
      },
      'type:error': {backgroundColor: '#5C0A18'},
    },
  },
});

function renderContent(content: ToastContent): VNodeChild {
  if (isVNode(content)) return content;
  if (typeof content === 'function' || (typeof content === 'object' && content !== null)) {
    return h(content as Component);
  }
  return content;
}

function customContent({type, body, endContent, dismiss}: ToastContentRenderProps, hasClose = true) {
  return h('div', {style: {display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-3)', width: '100%'}}, [
    h('div', {style: {
      alignSelf: 'stretch', width: '4px', borderRadius: 'var(--radius-full)', flexShrink: 0,
      backgroundColor: type === 'error' ? 'var(--color-text-red)' : 'var(--color-accent)',
    }}),
    h('div', {style: {flex: 1, minWidth: 0}}, [renderContent(body)]),
    hasClose ? renderContent(endContent) : null,
    hasClose ? button('Dismiss custom toast', dismiss, 'ghost', 'sm') : null,
  ]);
}

function show(label: string, options: ToastOptions, position?: 'bottomEnd') {
  const Trigger = defineComponent({
    setup() {
      const {toast} = useManagedToast();
      return () => button(label, () => toast(options));
    },
  });
  return () => position ? viewport(() => h(Trigger), {position, maxVisible: 1}) : h(Trigger);
}

const ProviderlessContent = defineComponent({
  setup() {
    const {toast} = useManagedToast();
    return () => h(Card, {padding: 4}, {default: () => stack(() => [
      h('p', {style: {margin: 0, fontSize: '14px'}}, 'No LayerProvider: the hook creates a fallback viewport on document.body automatically.'),
      button('Show toast', () => toast({body: 'Works without a provider!'})),
    ])});
  },
});

function specimens(label: string) {
  return stack(() => [
    h(Heading, {level: 4}, {default: () => label}),
    h(Toast, {...staticProps, type: 'info', body: saved}),
    h(Toast, {...staticProps, type: 'error', body: server}),
  ]);
}

const ThemedTriggers = defineComponent({
  setup() {
    const {toast} = useManagedToast();
    return () => stack(() => [
      button('Themed info toast', () => toast({body: saved})),
      button('Themed error toast', () => toast({body: server, type: 'error'}), 'destructive'),
    ], 2, true);
  },
});

const fixtures: readonly Fixture[] = [
  story('Default', () => show('Show toast', {body: 'This is an info toast'})),
  story('ShownOnMount', () => {
    const {toast} = useManagedToast();
    onMounted(() => toast({body: 'Shown as the page mounted', isAutoHide: false, uniqueID: 'shown-on-mount'}));
    return () => button('Show another toast', () => toast({body: 'This is an info toast'}));
  }),
  story('Types', () => {
    const {toast} = useManagedToast();
    const types: ToastType[] = ['info', 'error'];
    return () => stack(() => types.map(type => button(type,
      () => toast({body: 'This is a ' + type + ' notification.', type}),
      type === 'error' ? 'destructive' : 'secondary',
    )), 2, true);
  }),
  story('WithAction', record => {
    const {toast} = useManagedToast();
    return () => stack(() => [
      button('With button', () => toast({
        body: 'Item deleted', isAutoHide: false,
        endContent: button('Undo', () => record('Undo!'), 'secondary', 'sm'),
      })),
      button('With link', () => toast({
        body: 'Your report is ready.', isAutoHide: false,
        endContent: h(Link, {
          href: '#', hasUnderline: true,
          onClick: (event: MouseEvent) => { event.preventDefault(); record('View report'); },
        }, {default: () => 'View report'}),
      }), 'secondary'),
    ], 2, true);
  }),
  story('ErrorPersists', () => {
    const {toast} = useManagedToast();
    return () => button('Trigger error', () => toast({body: 'Check your network connection and try again.', type: 'error'}), 'destructive');
  }, undefined, playDismissLast),
  story('ProgrammaticDismiss', () => {
    const {toast} = useManagedToast();
    let dismiss: ToastDismissFn | undefined;
    return () => stack(() => [
      button('Show persistent toast', () => { dismiss = toast({body: 'Uploading...', isAutoHide: false}); }),
      button('Dismiss', () => { dismiss?.(); dismiss = undefined; }, 'secondary'),
    ], 2, true);
  }),
  story('Deduplication', () => {
    const {toast} = useManagedToast();
    return () => stack(() => [
      button('Offline (ignore)', () => toast({
        body: 'You are offline', uniqueID: 'offline', collisionBehavior: 'ignore', isAutoHide: false,
      })),
      button('Progress (overwrite)', () => toast({
        body: 'Uploading... ' + Math.floor(Math.random() * 100) + '%',
        uniqueID: 'upload-progress', collisionBehavior: 'overwrite', isAutoHide: false,
      }), 'secondary'),
    ], 2, true);
  }),
  story('Stacking', () => {
    const {toast} = useManagedToast();
    let count = 0;
    return () => button('Add toast', () => {
      count++;
      const type = count % 2 ? 'error' : 'info';
      toast({body: 'Toast #' + count + ' — ' + type + ' notification.', type});
    });
  }),
  story('NarrowLayoutReference', () => () => h('div', {style: {width: '280px', maxWidth: '100%'}}, [
    h(Toast, {
      ...staticProps, type: 'info', body: 'Arbeitsbereichsbenachrichtigungseinstellungen gespeichert',
      endContent: button('Undo', undefined, 'secondary', 'sm'),
    }),
  ]), 'Narrow layout reference'),
  ...mobileStories,
  story('NoProvider', () => {
    // The docs shell has its own viewport. Clear the injection for this subtree
    // so useToast exercises the same providerless path as the standalone source.
    provide(TOAST_CONTEXT_KEY as InjectionKey<ToastContextValue | null>, null);
    return () => h(ProviderlessContent);
  }),
  ...overlayStories,
  story('ThemedToast', () => {
    const theme = useTheme();
    return () => stack(() => [
      specimens('Default'),
      h(Theme, {theme: brandTheme, mode: theme.mode}, {default: () => specimens('brandToastTheme')}),
    ], 4, true, true);
  }),
  story('ThemedToastLive', () => {
    const theme = useTheme();
    return () => h(Theme, {theme: brandTheme, mode: theme.mode}, {
      default: () => viewport(() => h(ThemedTriggers)),
    });
  }),
  story('CustomContent', () => {
    const {toast} = useManagedToast();
    return () => stack(() => [
      button('Show', () => toast({body: saved, renderContent: customContent})),
      button('With an action', () => toast({
        body: 'Row deleted.', endContent: button('Undo', undefined, 'ghost', 'sm'), renderContent: customContent,
      }), 'secondary'),
      button('Error', () => toast({body: server, type: 'error', renderContent: customContent}), 'destructive'),
      button('Layout without a close', () => toast({
        body: 'This layout relies on auto-hide.', renderContent: props => customContent(props, false),
      }), 'ghost'),
      button('Two lines', () => toast({
        body: stack(() => [
          h(Text, {weight: 'semibold'}, {default: () => 'Upload complete'}),
          h(Text, {}, {default: () => '3 files uploaded'}),
        ], 0),
        renderContent: customContent,
      }), 'ghost'),
      button('Without renderContent', () => toast({body: 'A toast from code that knows nothing about it.'}), 'ghost'),
    ], 2, true, true);
  }, 'Custom content (renderContent)', playCustomAnnouncement),
  story('LogicalPlacement', () => show(
    'Show toast', {body: 'Placement follows the document direction.'}, 'bottomEnd',
  ), 'Logical placement follows direction'),
];

export default fixtures;
