// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type Component, type VNode, type VNodeChild} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Item, type ItemProps} from '@syntrofic/core/Item';
import {Stack} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {createSwipe} from '@syntrofic/core/Swipe';
import {Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {DeleteIcon, DocumentIcon, MailIcon, SearchIcon, ShareIcon, UserIcon} from '../../../templates/shared/templateIcons';
import {Cog6ToothIcon} from './breadcrumbStoryIcons';
import {ArrowUturnLeftIcon} from './buttonGroupStoryIcons';
import {ArchiveBoxIcon} from './dropdownMenuStoryIcons';
import {BellIcon} from './selectorStoryIcons';
import {ChatBubbleLeftIcon, PencilSquareIcon} from './textAreaStoryIcons';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const noop = () => {};
const icon = (component: Component) => h(Icon, {icon: component, size: 'sm'});
const avatar = (name: string) => h(Avatar, {name, size: 40});
const badge = (label: string) => h(Badge, {label});
const secondary = (text: string) => h(Text, {color: 'secondary'}, {default: () => text});
const item = (label: VNodeChild, props: ItemProps = {}) => h(Item, {label, ...props});
const stack = (children: VNodeChild[], gap: 0 | 4 = 0) => h(Stack, {gap}, {default: () => children});
const narrow = (children: VNode[]) => h('div', {style: {maxWidth: '420px'}}, children);
const list = (children: VNode[], listStyle?: 'decimal' | 'disc', start?: number) =>
  h(List, {listStyle, start}, {default: () => children});
const iconAction = (label: string, component: Component) => h(IconButton, {
  label, icon: h(Icon, {icon: component}), variant: 'ghost', size: 'sm',
});
function staticStory(name: string, render: () => VNode) { return story(name, () => render); }

const markerAnatomy = story('MarkerAnatomy', () => {
  const open = ref(false);
  const field = (name: string, label: string) => h('span', {'data-anatomy-slot': name}, label);
  const props = () => ({
    startContent: field('start', 'S'), label: field('label', 'A row label that can wrap naturally'),
    description: 'Secondary description', endContent: field('end', 'E'), align: 'first-line' as const,
  });
  const marker = () => field('marker', '•');
  const sample = (name: string, vnode: VNode) => h('div', {'data-marker-case': name}, [vnode]);
  return () => h('div', {'data-marker-anatomy': '', style: {
    display: 'flex', flexDirection: 'column', gap: '16px', width: '320px', maxWidth: '100%',
  }}, [
    sample('numbered', list([h(ListItem, props())], 'decimal', 99)),
    sample('bulleted', list([h(ListItem, {...props(), isSelected: true})], 'disc')),
    sample('marked-item', h(Item, {...props(), marker: marker()})),
    sample('unmarked-item', h(Item, props())),
    h(Button, {label: 'Toggle marker menu', onClick: () => { open.value = !open.value; }}),
    open.value ? h('div', {role: 'menu', 'aria-label': 'Marker anatomy menu', 'data-marker-case': 'menu'}, [
      h(Item, {...props(), marker: marker(), role: 'menuitem', tabindex: 0, onClick: noop}),
    ]) : null,
  ]);
});
const fileBrowser = story('FileBrowser', () => {
  const selected = ref(new Set(['doc1']));
  return () => stack([
    ['doc1', 'design-spec.pdf', 'Modified 2 hours ago', '2.4 MB'],
    ['doc2', 'architecture-diagram.png', 'Modified yesterday', '1.2 MB'],
    ['doc3', 'meeting-notes.md', 'Modified 3 days ago', '48 KB'],
  ].map(([id, label, description, size]) => h(Item, {key: id, label, description,
    startContent: icon(DocumentIcon), endContent: secondary(size), isSelected: selected.value.has(id),
    onClick: () => {
      if (selected.value.has(id)) selected.value.delete(id);
      else selected.value.add(id);
    },
  })));
});
const title = 'Investigate why the session list jumps when a long title wraps onto a second line';
function firstLine(name: string, child: VNode, dir?: 'rtl') {
  return h('div', {'data-first-line-case': name, dir, style: {inlineSize: '320px'}}, [child]);
}
const dot = () => h(StatusDot, {variant: 'success', label: 'Active'});
const age = () => h(Text, {type: 'supporting', color: 'secondary'}, {default: () => '12m'});
const lineItem = (options: ItemProps = {}) => h(Item, {
  align: 'first-line', startContent: dot(), label: h('span', title), endContent: age(), ...options,
});
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const aligned = story('AlignFirstLine', () => () => stack([
  firstLine('wrapped', lineItem()),
  firstLine('wrapped-description', lineItem({description: 'astryx · 3 files changed'})),
  firstLine('clamped', lineItem({label: title, labelLines: 2})),
  firstLine('compact', lineItem({density: 'compact'})),
  firstLine('spacious', lineItem({density: 'spacious'})),
  firstLine('avatar-description', lineItem({
    startContent: h(Avatar, {name: 'Ada Lovelace', size: 'lg'}), label: 'Ada Lovelace', description: 'Design systems',
  })),
  firstLine('interactive', lineItem({onClick: noop})),
  firstLine('rtl', lineItem({label: h('span', 'تحقق من سبب قفز قائمة الجلسات عندما يلتف عنوان طويل إلى سطر ثان')}), 'rtl'),
  firstLine('list-item', list([h(ListItem, {
    align: 'first-line', startContent: dot(), label: h('span', title), endContent: age(),
  })])),
  firstLine('radio-list-item', h(RadioList, {label: 'Plan', value: 'team', onChange: noop}, {default: () =>
    h(RadioListItem, {value: 'team', align: 'first-line', label: h('span', title)}),
  })),
], 4), {
  async play(canvas, signal) {
    await canvas.ownerDocument.fonts?.ready;
    const view = canvas.ownerDocument.defaultView;
    if (!view || signal.aborted) return;
    const cases = canvas.querySelectorAll<HTMLElement>('[data-first-line-case]');
    assert(cases.length === 10, 'Expected all ten first-line alignment cases');
    for (const wrapper of cases) {
      const row = wrapper.querySelector<HTMLElement>('.astryx-item');
      const name = wrapper.dataset.firstLineCase;
      assert(row && row.dataset.align === 'first-line', `${name}: expected first-line alignment`);
      const children = Array.from(row.children) as HTMLElement[];
      const content = children.find(child => view.getComputedStyle(child).flexGrow === '1');
      const label = content?.firstElementChild;
      assert(label, `${name}: missing label`);
      const firstLineCenter = label.getBoundingClientRect().top + parseFloat(view.getComputedStyle(label).lineHeight) / 2;
      const contentTop = row.getBoundingClientRect().top + parseFloat(view.getComputedStyle(row).paddingBlockStart);
      const slots = children.filter(child => child !== content && !['absolute', 'fixed'].includes(view.getComputedStyle(child).position));
      assert(slots.length > 0, `${name}: missing alignment slots`);
      for (const slot of slots) {
        const box = (slot.firstElementChild ?? slot).getBoundingClientRect();
        assert(Math.abs(box.top + box.height / 2 - firstLineCenter) <= 0.5, `${name}: slot center off the first line`);
        assert(slot.getBoundingClientRect().top >= contentTop - 0.5, `${name}: slot protrudes into row padding`);
      }
    }
  },
});

function swipeExample(commit = false) {
  return story(commit ? 'SwipeCommit' : 'SwipeActions', () => {
    const rows = ref(Array.from({length: commit ? 5 : 6}, (_, id) => ({
      id, label: `${commit ? 'Notification' : 'Message'} ${id + 1}`, isUnread: id % 2 === 0,
    })));
    const toggle = ({itemKey}: {itemKey?: string | number}) => {
      rows.value = rows.value.map(row => row.id === itemKey ? {...row, isUnread: !row.isUnread} : row);
    };
    const remove = ({itemKey}: {itemKey?: string | number}) => {
      rows.value = rows.value.filter(row => row.id !== itemKey);
    };
    function messageSwipe(label: string) {
      return createSwipe({
        leading: [{id: 'read', label, icon: icon(MailIcon), onActivate: toggle}],
        trailing: [
          {id: 'archive', label: 'Archive', icon: icon(ArchiveBoxIcon), onActivate: remove, variant: 'neutral', hasRemoval: true},
          {id: 'delete', label: 'Delete', icon: icon(DeleteIcon), onActivate: remove, variant: 'destructive', hasRemoval: true},
        ],
      });
    }
    const read = messageSwipe('Read');
    const unread = messageSwipe('Unread');
    const dismiss = createSwipe({trailing: [{
      id: 'dismiss', label: 'Dismiss', icon: icon(DeleteIcon), onActivate: remove, variant: 'destructive', hasRemoval: true,
    }], swipeBehavior: 'commit'});
    return () => list(rows.value.length ? rows.value.map(row => h(ListItem, {
      key: row.id, itemKey: row.id, label: row.label, onClick: noop,
      description: commit ? 'Swipe toward the start to dismiss' : row.isUnread ? 'Unread' : 'Read',
      endContent: secondary(commit ? 'Dismiss' : (row.isUnread ? 'Mark read' : 'Mark unread') + ' · Archive · Delete'),
      swipe: commit ? dismiss : row.isUnread ? read : unread,
    })) : [h(ListItem, {label: commit ? 'All caught up.' : 'All done.'})]);
  });
}
const states = [
  ['Rest', {}], ['Highlighted', {isHighlighted: true}], ['Selected', {isSelected: true}],
  ['Disabled', {isDisabled: true}], ['Selected and disabled', {isSelected: true, isDisabled: true}],
] as const;

export default [
  markerAnatomy,
  story('Default', attrs => () => item('Alice Johnson', {
    startContent: icon(UserIcon), description: 'Software Engineer', endContent: badge('Admin'), ...attrs,
  }), {props: {align: 'center', density: 'balanced'},
    argOptions: {align: ['center', 'start', 'first-line'], density: ['compact', 'balanced', 'spacious']}}),
  staticStory('ContactList', () => stack([
    item('Alice Johnson', {description: 'Engineering Lead', startContent: avatar('Alice Johnson'), endContent: badge('Admin'), onClick: noop}),
    item('Bob Smith', {description: 'Product Designer', startContent: avatar('Bob Smith'), onClick: noop}),
    item('Carol Williams', {description: 'Data Scientist', startContent: avatar('Carol Williams'), endContent: secondary('Away'), onClick: noop}),
  ])),
  staticStory('Notifications', () => stack([
    item(h('span', [h('b', 'Alice'), ' commented on your PR']), {
      startContent: avatar('Alice'), description: 'Looks good, one nit on the error handling...',
      endContent: secondary('2h ago'), descriptionLines: 1, onClick: noop,
    }),
    item('Build completed successfully', {
      startContent: h('div', {style: {display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--color-neutral)'}}, [icon(BellIcon)]),
      description: 'Pipeline #4521 — all 42 tests passed', endContent: secondary('5h ago'), descriptionLines: 1, onClick: noop,
    }),
  ])),
  staticStory('CompactMenu', () => stack([
    item('Edit', {startContent: icon(PencilSquareIcon), density: 'compact', onClick: noop}),
    item('Settings', {startContent: icon(Cog6ToothIcon), description: 'Manage your preferences', density: 'compact', onClick: noop}),
    item('Messages', {startContent: icon(ChatBubbleLeftIcon), endContent: badge('12'), density: 'compact', onClick: noop}),
  ])),
  staticStory('SpaciousRows', () => stack([
    item('Product updates', {startContent: icon(BellIcon), description: 'Major announcements and release notes', density: 'spacious'}),
    item('Team messages', {startContent: icon(ChatBubbleLeftIcon), description: 'Direct messages, mentions, and thread replies',
      endContent: badge('4'), density: 'spacious'}),
  ])),
  fileBrowser,
  staticStory('SearchResults', () => stack([
    item(h('span', ['Astryx ', h('b', 'Button'), ' Component']), {
      startContent: icon(SearchIcon), description: 'Primary interactive element for triggering actions...', descriptionLines: 1, href: '/docs/button',
    }),
    item(h('span', ['Astryx ', h('b', 'Button'), 'Group']), {
      startContent: icon(SearchIcon), description: 'Groups related buttons into a single connected control...', descriptionLines: 1, href: '/docs/button-group',
    }),
  ])),
  staticStory('WithEndActions', () => narrow([
    item('Quarterly report', {description: 'Opens the report', onClick: noop, endContent: iconAction('Share Quarterly report', ShareIcon)}),
    item('Archived notes', {description: 'No row action', endContent: iconAction('Restore Archived notes', ArrowUturnLeftIcon)}),
  ])),
  staticStory('WithTokenAction', () => narrow([
    item('Launch plan', {description: 'Opens the plan', onClick: noop, endContent: h(Token, {label: 'Design', onClick: noop})}),
  ])),
  staticStory('NumberedWithActions', () => narrow([list([
    h(ListItem, {label: 'Open the report', onClick: noop}), h(ListItem, {label: 'Read the summary', href: '#summary'}),
  ], 'decimal')])),
  staticStory('Disabled', () => stack([
    item('Active item', {startContent: icon(UserIcon), description: 'This item is interactive', onClick: noop}),
    item('Disabled item', {startContent: icon(UserIcon), description: 'This item cannot be interacted with', onClick: noop, isDisabled: true}),
  ])),
  staticStory('States', () => stack(states.map(([label, state]) => h(Item, {
    key: label, label, ...state, startContent: icon(DocumentIcon), description: 'Edited 2 hours ago', endContent: badge('Draft'), onClick: noop,
  })))),
  staticStory('AlignStart', () => item('Alice Johnson', {
    align: 'start', startContent: avatar('Alice'), endContent: secondary('Just now'),
    description: 'This is a longer description that wraps across multiple lines to demonstrate the align=start behavior, which positions the start and end content at the top rather than vertically centering them.',
  })),
  aligned, swipeExample(), swipeExample(true),
] satisfies readonly Fixture[];
