// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Fragment, defineComponent, h, onBeforeUnmount, ref, type VNode} from 'vue';
import {AlertDialog, useImperativeAlertDialog, type AlertDialogProps} from '@syntrofic/core/AlertDialog';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast, type ToastDismissFn} from '@syntrofic/core/Toast';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const deleteItem = {
  title: 'Delete item?',
  description: 'This action cannot be undone. The item and all its data will be permanently removed.',
  actionLabel: 'Delete',
};
const narrow = {
  title: 'Permanently delete this workspace?',
  description: 'Everyone will lose access to its dashboards, saved queries, and sharing links. This cannot be undone.',
  cancelLabel: 'Keep this workspace',
  actionLabel: 'Permanently delete workspace',
};

function story(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name, setup})};
}

type AlertStoryProps = Omit<AlertDialogProps, 'isOpen' | 'onOpenChange' | 'onAction'>;

function inline(name: string, props: AlertStoryProps): Fixture {
  return {
    name,
    view: AlertDialog,
    props: {
      width: undefined, actionVariant: 'destructive', ...props,
      isOpen: true, isInline: true, onOpenChange: () => {}, onAction: () => {},
    },
    fullscreenArgs: ['isOpen', 'isInline', 'title', 'description', 'cancelLabel', 'actionLabel', 'actionVariant', 'width'],
  };
}

function confirmation(
  name: string,
  label: string,
  props: AlertStoryProps,
  variant: ButtonVariant = 'destructive',
): Fixture {
  return story(name, () => {
    const open = ref(false);
    return () => h(Fragment, [
      h(Button, {label, variant, onClick: () => { open.value = true; }}),
      h(AlertDialog, {
        ...props,
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        onAction: () => { open.value = false; },
      }),
    ]);
  });
}

const replayDeleteAlert: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected an alert canvas window');
  const findButton = (root: ParentNode, name: string) => Array.from(root.querySelectorAll('button')).find(button =>
    (button.getAttribute('aria-label') ?? button.textContent?.trim()) === name,
  );
  const visibleAlert = () => Array.from(doc.querySelectorAll<HTMLElement>('[role="alertdialog"]'))
    .find(alert => alert.getClientRects().length > 0 && alert.textContent?.includes('Delete item?'));
  const trigger = await waitForStoryElement(canvas, signal, () => findButton(canvas, 'Delete item'));

  for (const action of ['Cancel', 'Delete'] as const) {
    trigger.focus();
    trigger.click();
    const alert = await waitForStoryElement(canvas, signal, visibleAlert);
    const button = await waitForStoryElement(canvas, signal, () => findButton(alert, action));
    const clicks: string[] = [];
    const record = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest('button');
      if (target) clicks.push(target.getAttribute('aria-label') ?? target.textContent?.trim() ?? '');
    };
    alert.addEventListener('click', record, true);
    try {
      button.click();
      await waitForStoryElement(canvas, signal, () => !visibleAlert() ? trigger : undefined);
      for (let frame = 0; frame < 4 && !signal.aborted; frame++) {
        await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
      }
      if (signal.aborted) return;
      if (clicks.length !== 1 || clicks[0] !== action) throw new Error(`Expected a single ${action} activation`);
    } finally {
      alert.removeEventListener('click', record, true);
    }
  }

  trigger.focus();
  trigger.click();
  const alert = await waitForStoryElement(canvas, signal, visibleAlert);
  alert.dispatchEvent(new view.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
  await waitForStoryElement(canvas, signal, () =>
    !visibleAlert() && doc.activeElement === trigger ? trigger : undefined,
  );
};

const fixtures: readonly Fixture[] = [
  {...confirmation('Delete', 'Delete item', deleteItem), play: replayDeleteAlert},
  story('Async', () => {
    const open = ref(false);
    const loading = ref(false);
    let pending: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(pending));
    function revoke() {
      loading.value = true;
      pending = setTimeout(() => {
        loading.value = false;
        open.value = false;
      }, 2000);
    }

    return () => h(Fragment, [
      h(Button, {label: 'Revoke access', variant: 'destructive', onClick: () => { open.value = true; }}),
      h(AlertDialog, {
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        title: 'Revoke access?',
        description: 'This user will immediately lose access to all shared resources.',
        actionLabel: 'Revoke',
        isActionLoading: loading.value,
        onAction: revoke,
      }),
    ]);
  }),
  inline('DesktopFinePointer', deleteItem),
  inline('NarrowFinePointer', narrow),
  inline('MobileTouch', narrow),
  story('Imperative', () => {
    const alert = useImperativeAlertDialog();
    return () => h(Fragment, [
      h(Button, {
        label: 'Delete item',
        variant: 'destructive',
        onClick: () => alert.show({
          title: 'Delete item?',
          description: 'This action cannot be undone.',
          actionLabel: 'Delete',
          onAction: alert.hide,
        }),
      }),
      alert.element.value,
    ]);
  }),
  confirmation('CustomCancelLabel', 'Discard draft', {
    title: 'Discard this draft?',
    description: 'Your unsaved edits will be lost.',
    cancelLabel: 'Keep editing',
    actionLabel: 'Discard',
  }, 'secondary'),
  confirmation('LongContent', 'Delete workspace', {
    title: 'Delete the entire Marketing Analytics workspace and everything inside it?',
    description: 'This removes 1,284 documents, 37 dashboards, every saved query, and all sharing links, for all 62 members of the workspace. Exports already scheduled will stop running. Anyone holding a link will get a 404 instead of the content. This cannot be undone, and support cannot restore it for you afterwards.',
    actionLabel: 'Delete workspace',
  }),
  inline('Inline', {...deleteItem, description: 'This action cannot be undone.'}),
  story('AlertOverAToast', () => {
    const open = ref(false);
    const undoCount = ref(0);
    const toast = useToast();
    let dismiss: ToastDismissFn | undefined;
    onBeforeUnmount(() => dismiss?.());

    function removeItem() {
      dismiss = toast({
        body: 'Item deleted.',
        uniqueID: 'alert-over-a-toast',
        isAutoHide: false,
        endContent: h(Button, {
          label: 'Undo', variant: 'secondary', onClick: () => { undoCount.value++; },
        }),
      });
      open.value = false;
    }

    return () => h(Stack, {gap: 2}, {default: () => [
      h(Button, {label: 'Delete item', variant: 'destructive', onClick: () => { open.value = true; }}),
      h(Text, {}, {default: () => `Undo taps: ${undoCount.value}`}),
      h(AlertDialog, {
        ...deleteItem,
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        onAction: removeItem,
      }),
    ]});
  }),
];

export default fixtures;
