import {h, ref, type VNodeChild} from 'vue';
import {BottomSheet, type StandaloneBottomSheetProps} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

export type SheetOptions = Omit<StandaloneBottomSheetProps, 'isOpen' | 'onOpenChange'>;
export const sheetStoryStyle = {minHeight: '480px', padding: '32px'};

export function bottomSheetStory(
  name: string, setup: (action: OverlayStoryAction) => () => VNodeChild,
  options: Pick<Fixture, 'title' | 'play'> & {padding?: number} = {},
): Fixture {
  const {padding = 32, ...fixtureOptions} = options;
  return overlayStory(name, action => {
    const render = setup(action);
    return () => h('div', {style: {...sheetStoryStyle, padding: `${padding}px`}}, [render()]);
  }, {...fixtureOptions, layout: 'fullscreen'});
}

export function storySheet(action: OverlayStoryAction, initiallyOpen = false) {
  const open = ref(initiallyOpen);
  function set(next: boolean) { open.value = next; action('Open changed', next); }
  return {
    open,
    set,
    close: () => set(false),
    opener: (label: string) => h(Button, {label, onClick: () => set(true)}),
    render: (options: SheetOptions, content: () => VNodeChild, key?: string) => h(BottomSheet, {
      ...options, key, isOpen: open.value, onOpenChange: set,
    }, {default: content}),
  };
}

export function sheetSection(children: VNodeChild[], gap: 2 | 3 | 4 = 4, hasPadding = true) {
  return h(Section, {padding: hasPadding ? 4 : undefined}, {default: () => h(VStack, {gap}, {default: () => children})});
}

export const sheetHeading = (label: string, level: 2 | 3 = 3) => h(Heading, {level}, () => label);
export const supportingText = (text: string) => h(Text, {type: 'supporting', color: 'secondary'}, () => text);

// Both pinned flows leave the notification overview open after its entrance.
export function replayNotificationSheet(hasScrim = true): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view) throw new Error('The BottomSheet replay requires a browser window');
    const trigger = await waitForStoryElement(canvas, signal, () => canvas.querySelector('button'));
    trigger.click();
    await new Promise<void>(resolve => {
      const finish = () => {
        view.clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        resolve();
      };
      const timer = view.setTimeout(finish, 500);
      signal.addEventListener('abort', finish, {once: true});
      if (signal.aborted) finish();
    });
    await waitForStoryElement(canvas, signal, () =>
      Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[aria-label="Set up notifications"]')).find(dialog => {
        const isModal = dialog.matches(':modal');
        const isNonModalOpen = typeof dialog.showPopover === 'function'
          ? dialog.matches('[popover]:popover-open')
          : dialog.open;
        const isPresented = hasScrim ? isModal : !isModal && isNonModalOpen;
        if (!isPresented) return false;
        return Array.from(dialog.querySelectorAll<HTMLButtonElement>('button')).some(button =>
          (button.getAttribute('aria-label') ?? button.textContent?.trim()) === 'Continue' &&
          button.getClientRects().length > 0 && !button.closest('[inert], [hidden]'),
        );
      }),
    );
  };
}
