// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, ref, type PropType, type VNodeChild} from 'vue';
import {BottomSheet, type BottomSheetHeight} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {useAnnounce} from '@syntrofic/core/hooks';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import type {SpacingStep} from '@syntrofic/core/utils';
import {keyboardDelegationStory, mobileKeyboardStory, nestedPopoverStory} from './bottomSheetKeyboardViews';
import {
  bottomSheetStory, sheetHeading, sheetSection, sheetStoryStyle, storySheet, supportingText, type SheetOptions,
} from './bottomSheetStorySupport';
import {waitForStoryElement} from './storyInteractions';
import type {Fixture} from './storyCatalog';

function shownSheet(
  name: string, options: SheetOptions, content: () => VNodeChild, play?: Fixture['play'],
): Fixture {
  const view = defineComponent({
    name: `${name}BottomSheetStory`,
    props: {
      label: {type: String, required: true},
      height: String as PropType<BottomSheetHeight>,
      padding: Number as PropType<SpacingStep>,
    },
    emits: {action: (_label: string, _value: boolean) => true},
    setup(props, {emit}) {
      const sheet = storySheet((label, value) => emit('action', label, value === true), true);
      return () => h('div', {style: sheetStoryStyle}, [sheet.render({
        label: props.label, height: props.height, padding: props.padding,
      }, content)]);
    },
  });
  return {
    name, view, layout: 'fullscreen', play, props: {...options},
    fullscreenArgs: ['label', 'padding'], argOptions: {height: ['hug', 'capped', 'tall']},
  };
}

function readingPlay(label: string, isScrollable: boolean): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    await waitForStoryElement(canvas, signal, () => {
      const bodies = canvas.querySelectorAll<HTMLElement>('dialog[open] [role="group"]');
      const body = Array.from(bodies).find(group => group.getAttribute('aria-label') === label);
      if (!body || body.getClientRects().length === 0) return undefined;
      const matches = isScrollable ? body.getAttribute('data-scrollable-block') === 'true' && body.getAttribute('tabindex') === '0'
        : !body.hasAttribute('data-scrollable-block') && !body.hasAttribute('tabindex');
      return matches ? body : undefined;
    });
  };
}

function triggeredSheet(
  name: string, opener: string, options: SheetOptions,
  content: (close: () => void) => VNodeChild, title?: string,
): Fixture {
  return bottomSheetStory(name, action => {
    const sheet = storySheet(action);
    return () => [sheet.opener(opener), sheet.render(options, () => content(sheet.close))];
  }, {title});
}

function detailsRows(count: number, title: (index: number) => string, caption: (index: number) => string) {
  return Array.from({length: count}, (_, index) => h(VStack, {key: index, gap: 1}, {default: () => [
    h(Text, {type: 'label'}, () => title(index)), supportingText(caption(index)),
  ]}));
}
const nearby = (count: number) => detailsRows(count, index => `Place ${index + 1}`, index => `${(0.2 + index * 0.3).toFixed(1)} mi away`);
const done = (close: () => void) => h(Button, {label: 'Done', onClick: close});

const SaveAndDone = defineComponent({
  name: 'BottomSheetSaveAndDone',
  emits: ['done'],
  setup(_, {emit}) {
    const announce = useAnnounce();
    return () => h(Button, {label: 'Done', onClick: () => { announce('Saved'); emit('done'); }});
  },
});

function autofocusSheet(name: string, title: string, label: string, field: string, hasScrim: boolean): Fixture {
  return bottomSheetStory(name, action => {
    const sheet = storySheet(action);
    const value = ref('');
    return () => [sheet.opener('Open sheet'), sheet.render({label, hasScrim, height: 'hug'}, () => sheetSection([
      h(TextInput, {label: field, value: value.value, onChange: (next: string) => { value.value = next; }, hasAutoFocus: true}),
      done(sheet.close),
    ], 3))];
  }, {title});
}

function exitFocusStory(name: string, change: 'remove' | 'disable'): Fixture {
  return bottomSheetStory(name, action => {
    const sheet = storySheet(action);
    const changed = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(timer));
    function open() { clearTimeout(timer); changed.value = false; sheet.set(true); }
    function close() {
      sheet.close();
      clearTimeout(timer);
      timer = setTimeout(() => { changed.value = true; }, 100);
    }
    return () => [
      h(Button, {label: 'Open sheet', onClick: open}),
      sheet.render({label: 'Exit focus'}, () => h(Section, {}, {default: () =>
        change === 'remove' && changed.value ? null : h(Button, {
          label: 'Done', onClick: close, isDisabled: change === 'disable' && changed.value,
        }),
      })),
    ];
  });
}

const stories: readonly Fixture[] = [
  shownSheet('TextOnly', {label: 'Reading details', height: 'capped', padding: 0}, () => sheetSection([
    sheetHeading('Reading details', 2),
    ...Array.from({length: 16}, (_, index) => h(Text, {key: index}, () =>
      `Paragraph ${index + 1}. This sheet contains plain text. Use Tab to reach the scrolling area, then Arrow Down or Page Down to read the remaining content. Escape closes the sheet.`,
    )),
  ], 4, false), readingPlay('Reading details', true)),
  shownSheet('TextOnlyFitting', {label: 'Short details', height: 'capped', padding: 0}, () =>
    h(Section, {}, {default: () => h(Text, {}, () => 'This content fits without a separate keyboard scroll stop.')}),
  readingPlay('Short details', false)),
  shownSheet('ContainerPadding', {label: 'Order summary', height: 'hug', padding: 4}, () => h(VStack, {gap: 4}, {default: () => [
    sheetHeading('Order summary', 2),
    h(Text, {}, () => 'This content has no wrapper of its own. The sheet supplies the inset, exactly as Dialog does.'),
    h(Divider, {isFullBleed: true}),
    h(Text, {color: 'secondary'}, () => 'The divider above escapes the inset and spans the sheet.'),
  ]})),
  bottomSheetStory('Showcase', action => {
    const sheet = storySheet(action);
    const labels = ['In stock', 'On sale', 'Free shipping'];
    const checked = ref(labels.map(() => false));
    return () => [sheet.opener('Open sheet'), sheet.render({label: 'Filters'}, () => sheetSection([
      sheetHeading('Filters'), h(Divider),
      h(CheckboxList, {label: 'Filters', isLabelHidden: true}, {default: () => labels.map((label, index) => h(CheckboxListItem, {
        key: label, label, isChecked: checked.value[index],
        onCheck: (next: boolean) => { checked.value[index] = next; action(label, next); },
      }))}),
      h(Button, {label: 'Apply', onClick: sheet.close}),
    ]))];
  }),
  bottomSheetStory('SheetOverDialog', action => {
    const dialogOpen = ref(false);
    const sheet = storySheet(action);
    function setDialog(open: boolean) { dialogOpen.value = open; action('Dialog open changed', open); }
    return () => [
      h(Button, {label: 'Open dialog', onClick: () => setDialog(true)}),
      h(Dialog, {isOpen: dialogOpen.value, onOpenChange: setDialog, 'aria-label': 'Edit item'}, {default: () => sheetSection([
        h(DialogHeader, {title: 'Edit item', onOpenChange: setDialog}),
        sheet.opener('Open sheet'),
        sheet.render({label: 'Options'}, () => sheetSection([
          sheetHeading('Options'), h(CheckboxInput, {label: 'Notify me', value: false}),
          h(SaveAndDone, {onDone: sheet.close}),
        ])),
      ])}),
    ];
  }, {title: 'Sheet over a Dialog'}),
  triggeredSheet('FormPurpose', 'Edit profile', {label: 'Edit profile', purpose: 'form', height: 'hug'}, close => sheetSection([
    sheetHeading('Edit profile'),
    supportingText('Swiping down or clicking the scrim keeps this form open. Escape and the explicit actions can still close it.'),
    h(Button, {label: 'Save changes', onClick: close}),
  ]), 'Form purpose'),
  triggeredSheet('TallSheet', 'Open nearby places', {label: 'Nearby places', height: 'tall'}, () => sheetSection([
    supportingText('A Tall sheet fills most of the viewport and scrolls its content. It has no snap points, so a drag springs back; flick down to dismiss. Escape also dismisses.'),
    h(Divider), ...nearby(12),
  ], 3)),
  triggeredSheet('SnapPoints', 'Open nearby places', {label: 'Nearby places', height: 'tall', snapPoints: [0.5]}, () => sheetSection([
    supportingText('One extra stop, at half the viewport. Drag the handle down to collapse the sheet, then back up — the list keeps its scroll position. Flick down to dismiss.'),
    h(Divider), ...nearby(12),
  ], 3)),
  triggeredSheet('SnapPointsWithPeek', 'Open route', {label: 'Route', height: 'tall', snapPoints: ['96px', '50%']}, () => sheetSection([
    sheetHeading('To Ferry Building'),
    supportingText('Three stops: full, half the viewport, and a 96px peek. The half stop is a working surface — content laid out, scrim full. The peek is a glance: the sheet slides away rather than reflowing into a sliver, and the scrim thins.'),
    h(Divider), ...detailsRows(10, index => `Step ${index + 1}`, index => `Continue for ${(0.1 + index * 0.4).toFixed(1)} mi`),
  ], 3)),
  bottomSheetStory('NoScrim', action => {
    const sheet = storySheet(action);
    const count = ref(0);
    return () => [
      h(VStack, {gap: 3}, {default: () => [
        sheetHeading('Live page behind the overlay'),
        supportingText('A scrim is the semi-transparent overlay that covers and blocks the background. This example has no scrim, so the page stays visible and interactive. Open the sheet, then tap the counter below.'),
        sheet.opener('Open sheet'),
        h(Button, {label: `Background clicks: ${count.value}`, onClick: () => { count.value += 1; }}),
      ]}),
      sheet.render({label: 'Nearby places', hasScrim: false, height: 'capped'}, () => sheetSection([
        sheetHeading('No scrim'),
        supportingText('This is still an overlay, not inline content. The page behind stays live. Drag the handle to resize, flick down to dismiss, or press Escape while focus is here.'),
        h(Divider), ...nearby(8),
      ], 3)),
    ];
  }),
  triggeredSheet('HugHeight', 'Share page', {label: 'Share page', height: 'hug'}, close => sheetSection([
    sheetHeading('Share page'), supportingText('The sheet fits its content, up to 92% of the viewport.'), h(Divider),
    h(Button, {label: 'Copy link'}), h(Button, {label: 'Send in Messenger'}), h(Button, {label: 'Save for later'}), done(close),
  ])),
  triggeredSheet('CallerHeight', 'Open 500 px sheet', {label: 'Caller height', style: {height: '500px'}}, close => sheetSection([
    sheetHeading('Caller height'), supportingText("The caller sets this sheet's height to 500 px."), done(close),
  ]), 'Caller height (500 px)'),
  triggeredSheet('CallerHeightXstyle', 'Open 500 px xstyle sheet', {label: 'Caller height through xstyle', xstyle: {height: '500px'}},
    close => sheetSection([
      sheetHeading('Caller height through xstyle'), supportingText("The caller sets this sheet's height to 500 px through xstyle."), done(close),
    ]), 'Caller height through xstyle (500 px)'),
  triggeredSheet('HugHeightWithLongContent', 'View release notes', {label: 'Release notes', height: 'hug'}, close => sheetSection([
    sheetHeading('Release notes'),
    supportingText('The sheet hugs its content until it reaches 92% of the viewport, then the content scrolls within the sheet. Drag it to a snap point and the scrolling area resizes to the height you can actually see — except at the shortest peek, which slides below the viewport at full height rather than reflowing to a sliver.'),
    h(Divider), ...detailsRows(12, index => `Update ${index + 1}`, () => 'A summary of the improvements, fixes, and other changes in this update.'),
    done(close),
  ]), 'Hug height — Long content'),
  triggeredSheet('CappedHeightWithLongContent', 'View saved places', {label: 'Saved places', height: 'capped'}, close => sheetSection([
    sheetHeading('Saved places'), supportingText('The sheet opens at a capped height while the long list scrolls within it.'),
    h(Divider), ...detailsRows(12, index => `Saved place ${index + 1}`, () => 'Notes and details about this saved place.'), done(close),
  ]), 'Capped height — Long content'),
  mobileKeyboardStory,
  keyboardDelegationStory,
  nestedPopoverStory,
  autofocusSheet('NoScrimAutofocus', 'No scrim with a data-autofocus field', 'Filter places', 'Search', false),
  autofocusSheet('ModalAutofocus', 'Modal with a data-autofocus field', 'Edit note', 'Note', true),
  exitFocusStory('ExitFocusControlRemoved', 'remove'),
  exitFocusStory('ExitFocusControlDisabled', 'disable'),
  bottomSheetStory('RenderedWhileOpen', action => {
    const sheet = storySheet(action);
    const hasScrim = ref(true);
    return () => h(VStack, {gap: 2}, {default: () => [
      h(CheckboxInput, {label: 'Modal (scrim)', value: hasScrim.value, onChange: (next: boolean) => { hasScrim.value = next; }}),
      sheet.opener('Edit filters'),
      sheet.open.value ? h(BottomSheet, {isOpen: true, onOpenChange: sheet.set, hasScrim: hasScrim.value, label: 'Filters'}, {
        default: () => h(VStack, {gap: 2}, {default: () => [
          h(Text, {}, () => 'Removing this sheet while it is open returns focus.'), done(sheet.close),
        ]}),
      }) : null,
    ]});
  }),
];

export default stories;
