// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  computed,
  defineComponent,
  h,
  ref,
  useId,
  type CSSProperties,
  type VNodeChild,
} from 'vue';
import {useAnnounce} from '@syntrofic/core';
import {useCombobox} from '@syntrofic/core/Selector';
import {usePopover} from '@syntrofic/core/Popover';
import {Button} from '@syntrofic/core/Button';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

const people: Option[] = [
  {value: 'ada', label: 'Ada Lovelace'},
  {value: 'alan', label: 'Alan Turing'},
  {value: 'barbara', label: 'Barbara Liskov'},
  {value: 'edsger', label: 'Edsger Dijkstra'},
  {value: 'grace', label: 'Grace Hopper (away)', disabled: true},
  {value: 'katherine', label: 'Katherine Johnson'},
  {value: 'margaret', label: 'Margaret Hamilton'},
];

const settings: Option[] = [
  {value: 'notifications', label: 'Notifications'},
  {value: 'notification-sound', label: 'Notification sound'},
  {value: 'appearance', label: 'Appearance'},
  {value: 'language', label: 'Language and region'},
  {value: 'shortcuts', label: 'Keyboard shortcuts'},
  {value: 'password', label: 'Password'},
  {value: 'two-factor', label: 'Two-factor authentication'},
];

const style: Record<string, CSSProperties> = {
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    width: '360px',
    maxWidth: '100%',
    fontFamily: 'inherit',
  },
  field: {
    boxSizing: 'border-box',
    width: '100%',
    minHeight: '36px',
    paddingBlock: 'var(--spacing-2)',
    paddingInline: 'var(--spacing-3)',
    border: '1px solid var(--color-border-emphasized)',
    borderRadius: 'var(--radius-element)',
    backgroundColor: 'var(--color-background-surface)',
    color: 'var(--color-text-primary)',
    font: 'inherit',
  },
  list: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '224px',
    overflowY: 'auto',
    padding: 'var(--spacing-1)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-container)',
    backgroundColor: 'var(--color-background-popover)',
  },
  row: {
    paddingBlock: 'var(--spacing-2)',
    paddingInline: 'var(--spacing-3)',
    borderRadius: 'var(--radius-element)',
    color: 'var(--color-text-primary)',
    cursor: 'pointer',
    userSelect: 'none',
  },
  selected: {backgroundColor: 'var(--color-overlay-hover)'},
  disabled: {color: 'var(--color-text-disabled)', cursor: 'default'},
  layer: {minWidth: '240px', borderStyle: 'none'},
  muted: {margin: 0, color: 'var(--color-text-secondary)'},
};

function matching(options: Option[], query: string) {
  const needle = query.trim().toLowerCase();
  return needle === ''
    ? []
    : options.filter((option) => option.label.toLowerCase().includes(needle));
}

function resultWords(count: number, none: string) {
  return count === 0 ? none : count === 1 ? '1 result' : `${count} results`;
}

function field(kind: 'search' | 'assignee' | 'share') {
  return defineComponent({
    setup() {
      const listboxId = useId();
      const announce = useAnnounce();
      const query = ref('');
      const isOpen = ref(false);
      const picked = ref('');
      const shared = ref<string[]>([]);
      const isSearch = kind === 'search';
      const isAssignee = kind === 'assignee';
      const data = isSearch ? settings : people;
      const empty = isSearch ? 'No settings match' : 'No one matches';
      const label = isSearch
        ? 'Search settings'
        : isAssignee
          ? 'Assignee'
          : 'Add people';
      const popover = isAssignee
        ? usePopover({
            hasLightDismiss: true,
            hasCloseButton: false,
            hasAutoFocus: false,
            role: 'none',
          })
        : null;
      const options = computed(() => matching(data, query.value));
      const isShown = computed(
        () => (popover?.isOpen ?? isOpen.value) && query.value.trim() !== '',
      );
      function close() {
        if (popover) popover.hide();
        else isOpen.value = false;
      }
      function open() {
        if (query.value.trim() === '') return false;
        if (popover) popover.show();
        else isOpen.value = true;
      }

      const combobox = useCombobox({
        selectableItems: options,
        isOpen: isShown,
        hasSearch: true,
        onOpen: open,
        onClose: close,
        onSelect: (value) => {
          const option = data.find((item) => item.value === value);
          if (option) {
            if (kind === 'share')
              shared.value = [...shared.value, option.label];
            else picked.value = option.label;
          }
          query.value = '';
          if (popover) close();
        },
        listboxId,
      });

      function input(event: Event) {
        const previous = query.value.trim();
        query.value = (event.currentTarget as HTMLInputElement).value;
        const next = query.value.trim();
        if (isAssignee && !next) close();
        else open();
        combobox.setHighlightedIndex(
          isSearch ? -1 : options.value.findIndex((option) => !option.disabled),
        );
        if (next && next !== previous)
          announce(resultWords(options.value.length, empty));
      }

      function results(): VNodeChild {
        if (options.value.length === 0)
          return h('p', {style: style.muted}, empty);
        return h(
          'div',
          {
            ...combobox.getListboxProps(),
            'aria-label': isSearch ? 'Settings' : 'People',
            style: [style.list, isAssignee && style.layer],
          },
          options.value.map((option, index) => {
            const selected = index === combobox.highlightedIndex.value;
            return h(
              'div',
              {
                key: option.value,
                ...combobox.getOptionProps(index),
                style: [
                  style.row,
                  selected && style.selected,
                  option.disabled && style.disabled,
                ],
              },
              option.label,
            );
          }),
        );
      }

      return () => {
        const status = isSearch
          ? picked.value
            ? `Opened ${picked.value}`
            : 'Recent: Notifications, Appearance'
          : isAssignee
            ? picked.value
              ? `Assigned to ${picked.value}`
              : 'Unassigned'
            : shared.value.length
              ? `Shared with ${shared.value.join(', ')}`
              : 'Not shared yet';
        return h('div', {style: style.stack}, [
          h('input', {
            ref: popover?.triggerRef,
            'aria-label': label,
            type: 'text',
            value: query.value,
            ...combobox.getFieldProps(),
            placeholder: isSearch
              ? 'Search settings'
              : isAssignee
                ? 'Assign to'
                : undefined,
            onInput: input,
            onBlur: isSearch ? close : undefined,
            style: style.field,
          }),
          popover
            ? popover.render(results)
            : isShown.value
              ? results()
              : undefined,
          (!isSearch || !isShown.value) && h('p', {style: style.muted}, status),
        ]);
      };
    },
  });
}

const SharePeople = field('share');
const InDialog = defineComponent({
  setup() {
    const isOpen = ref(true);
    const setOpen = (open: boolean) => {
      isOpen.value = open;
    };
    return () => [
      h(Button, {
        label: 'Share',
        variant: 'secondary',
        onClick: () => setOpen(true),
      }),
      h(
        Dialog,
        {isOpen: isOpen.value, onOpenChange: setOpen},
        {
          default: () =>
            h(Layout, {
              header: h(DialogHeader, {title: 'Share', onOpenChange: setOpen}),
              content: h(LayoutContent, null, {default: () => h(SharePeople)}),
            }),
        },
      ),
    ];
  },
});

const stories: readonly Fixture[] = [
  {name: 'SearchField', view: field('search')},
  {name: 'AssigneeField', view: field('assignee')},
  {name: 'InDialog', view: InDialog},
];
export default stories;
