// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {Banner, type BannerProps, type BannerStatus} from '@syntrofic/core/Banner';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import type {Fixture} from './storyCatalog';

const statuses = ['info', 'warning', 'error', 'success'] as const;
const statusLabels: Record<(typeof statuses)[number], string> = {
  info: 'Info banner', warning: 'Warning banner', error: 'Error banner', success: 'Success banner',
};
const argOptions = {
  status: statuses, container: ['card', 'section'], elevation: ['none', 'low', 'med', 'high'],
};
const bannerControls = {
  container: 'card', elevation: 'none', isDismissable: false, collapsible: true,
} satisfies Partial<BannerProps>;
type BannerSlots = Record<string, () => VNode | VNode[] | false>;
type StoryBannerProps = BannerProps & {onDismiss?: () => void};

function args(name: string, props: StoryBannerProps, title?: string, slots?: BannerSlots): Fixture {
  const defaults = {...bannerControls, ...props};
  return {
    name, props: defaults, title, argOptions,
    fullscreenArgs: ['status', 'title', 'description', 'container', 'elevation', 'isDismissable',
      ...(typeof defaults.collapsible === 'boolean' ? ['collapsible'] : [])],
    view: slots || props.onDismiss ? defineComponent({
      inheritAttrs: false,
      emits: {action: (_message: string, _value: unknown) => true},
      setup: (_, {attrs, emit}) => () => h(Banner, {
        ...defaults, ...attrs,
        onDismiss: () => {
          props.onDismiss?.();
          emit('action', 'Dismiss', undefined);
        },
      }, slots),
    }) : undefined,
  };
}

function story(name: string, title: string, render: () => VNode): Fixture {
  return {name, title, view: defineComponent({setup: () => render})};
}

function action(label: string, variant: ButtonProps['variant'] = 'secondary') {
  return h(Button, {label, variant, size: 'sm'});
}

function stack(children: VNode[]) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, children);
}

const flexSlot = {
  default: () => h('div', {style: {padding: '40px', textAlign: 'center', color: 'var(--color-text-secondary)'}}, 'Flex Slot'),
  'end-content': () => action('Button'),
};
const collapsibleDemo: BannerProps = {status: 'info', title: 'Emphasized Text', description: 'Description text', isDismissable: true};

function list(items: string[], fontSize?: string) {
  return h('ul', {style: {margin: 0, paddingInlineStart: '20px', fontSize}}, items.map(item => h('li', {key: item}, item)));
}

// Heroicons 2.2.0, 24px solid shield-check (MIT).
const ShieldCheckIcon = () => h('svg', {
  viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true', 'data-slot': 'icon',
}, [
  h('path', {
    'fill-rule': 'evenodd',
    'clip-rule': 'evenodd',
    d: 'M12.516 2.17a.75.75 0 0 0-1.032 0 11.209 11.209 0 0 1-7.877 3.08.75.75 0 0 0-.722.515A12.74 12.74 0 0 0 2.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 0 0 .374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 0 0-.722-.516l-.143.001c-2.996 0-5.717-1.17-7.734-3.08Zm3.094 8.016a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z',
  }),
]);

function feature(status: BannerStatus, title: string, description: string, text: string, collapsible?: BannerProps['collapsible']) {
  return h(Banner, {status, title, description, isDismissable: true, collapsible}, {
    default: () => h('div', {style: {fontSize: '13px'}}, text),
  });
}

const stories: readonly Fixture[] = [
  args('Info', {status: 'info', title: 'A new software update is available.'}),
  args('Warning', {status: 'warning', title: 'Your trial expires in 3 days.'}),
  args('Error', {status: 'error', title: 'There was an error processing your request.'}),
  args('Success', {status: 'success', title: 'Your changes have been saved successfully.'}),
  args('Floating', {status: 'info', title: 'This banner floats above content.', description: 'A raised banner draws attention as an overlay.', elevation: 'med'}),
  args('WithDescription', {status: 'info', title: 'New update available', description: 'A new version of the application is available. Update now to get the latest features and improvements.'}),
  args('WithEndButton', {status: 'info', title: 'New update available', description: 'Version 2.0 is ready to install.'}, undefined, {
    'end-content': () => action('Update now', 'primary'),
  }),
  args('Dismissable', {status: 'warning', title: 'Your session will expire soon.', description: 'Please save your work to avoid losing changes.', isDismissable: true}),
  args('DismissableWithCallback', {status: 'info', title: 'This banner dismisses itself and calls onDismiss.', isDismissable: true, onDismiss: () => console.log('Dismissed!')}),
  args('SectionVariant', {status: 'info', title: 'System maintenance scheduled', description: 'The system will be undergoing maintenance on Saturday from 2:00 AM to 6:00 AM UTC.', container: 'section'}),
  args('CollapsibleContent', collapsibleDemo, 'Collapsible Content (Collapsed)', flexSlot),
  args('CollapsibleContentExpanded', {...collapsibleDemo, collapsible: {defaultIsOpen: true}}, 'Collapsible Content (Expanded)', flexSlot),
  args('AlwaysVisibleContent', {status: 'error', title: 'Multiple errors found', description: 'The following issues need to be resolved:', collapsible: false}, 'Content Always Visible (collapsible={false})', {
    default: () => list(['Email address is invalid', 'Password must be at least 8 characters', 'Username is already taken'], '13px'),
  }),
  args('ContentAreaWithAction', {
    status: 'warning', title: 'Configuration changes detected', description: 'Review the changes before they take effect.',
    isDismissable: true, collapsible: {defaultIsOpen: true},
  }, 'Content Area + Action Button', {
    'end-content': () => action('Review'),
    default: () => h('div', {style: {fontSize: '13px'}}, [
      h('p', {style: {margin: '0 0 8px'}}, 'Changed settings:'),
      list(['Authentication method updated', 'Rate limits modified']),
    ]),
  }),
  story('AllStatuses', 'All Status Variants', () => stack(statuses.map(
    status => h(Banner, {key: status, status, title: statusLabels[status]}),
  ))),
  story('AllFeatures', 'All Features Combined', () => stack([
    h(Banner, {status: 'info', title: 'Simple banner', description: 'Just the colored header area.'}),
    h(Banner, {status: 'info', title: 'With custom icon'}, {
      icon: () => h(Icon, {icon: ShieldCheckIcon, size: 'md', color: 'accent'}),
    }),
    h(Banner, {status: 'warning', title: 'Dismissable', description: 'Click the X to dismiss. Works without onDismiss.', isDismissable: true}),
    h(Banner, {status: 'info', title: 'With action button'}, {'end-content': () => action('Learn more')}),
    feature('error', 'With content, always visible', 'collapsible={false} drops the toggle.',
      'The content sits on a card-colored background, visually distinct from the status header above.', false),
    feature('error', 'With collapsible content', 'Click the chevron to expand. This is the default.',
      'This content sits on a card-colored background, visually distinct from the status header above.'),
    feature('success', 'Expanded by default', 'This content area starts open.',
      'Content is visible immediately because of defaultIsOpen.', {defaultIsOpen: true}),
    h(Banner, {status: 'error', title: 'Section container', description: 'Full-width with no border-radius.', container: 'section'}),
  ])),
  story('LongText', 'Overflow (long text and a long word)', () => stack([
    h(Banner, {
      status: 'error', title: 'Your subscription payment could not be processed because the card on file has expired',
      description: 'Update the payment method in billing settings to restore access to every workspace on this account before the grace period ends.', isDismissable: true,
    }),
    h(Banner, {
      status: 'warning', title: 'Pneumonoultramicroscopicsilicovolcanoconiosisdiagnosisunavailable',
      description: 'Verkehrsinfrastrukturfinanzierungsgesellschaftsvorstandsvorsitzender', isDismissable: true,
    }),
  ])),
  story('NarrowContainer', 'Narrow container (240px)', () => h('div', {style: {width: '240px'}}, [
    h(Banner, {status: 'info', title: 'Storage almost full', description: 'Free up space or upgrade your plan to keep syncing.', isDismissable: true}),
  ])),
  story('EmptySlots', 'Empty slots (falsy children and description)', () => stack([
    h(Banner, {status: 'info', title: 'No expand affordance', description: ''}, {default: () => false}),
    h(Banner, {status: 'success', title: 'Title only'}),
  ])),
  story('MultipleActionsNarrow', 'Multiple actions (narrow viewport)', () => h(Banner, {
    status: 'warning', title: 'A compute node is required', description: 'Attach one of the announcing compute nodes to continue this session.',
    isDismissable: true,
  }, {
    'end-content': () => ['Attach od-1234', 'Attach od-9999', 'Provision new'].map(label => action(label)),
  })),
];

export default stories;
