// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, ref, shallowRef, type CSSProperties, type PropType, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ComplexSelector, type ComplexSelectorContent, type ComplexSelectorHandle, type ComplexSelectorProps} from '@syntrofic/core/ComplexSelector';
import {LayerProvider} from '@syntrofic/core/Layer';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Token} from '@syntrofic/core/Token';
import {TreeList, type TreeListItemData} from '@syntrofic/core/TreeList';
import ComplexSelectorStoryGrid from './ComplexSelectorStoryGrid.vue';
import {categoryTree, destinationTree, type DestinationNode, type DestinationValue, type FruitValue} from './complexSelectorStoryData';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const fruitValue: FruitValue = {fruit: 'Apple', ripeness: 'Juicy'};
const wrapper = {width: '340px'};
const fruitContent = {width: '500px', padding: 'var(--spacing-2)'};
const treeContent = {width: '420px', padding: 'var(--spacing-3)'};
const toolbarContent = {width: '280px', padding: 'var(--spacing-3)'};
const separated: CSSProperties = {
  marginBlockStart: 'var(--spacing-3)', paddingBlockStart: 'var(--spacing-3)',
  borderBlockStart: 'var(--border-width) solid var(--color-border)',
};
const toolbar: CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 'var(--spacing-1)', width: '360px',
  padding: 'var(--spacing-1)', borderRadius: 'var(--radius-container)', backgroundColor: 'var(--color-background-muted)',
};
type Action = (label: string, value: unknown) => void;

function story(name: string, title: string, setup: (action: Action) => () => VNodeChild,
  extra: Pick<Fixture, 'layout' | 'play'> = {}): Fixture {
  return {
    name, title, ...extra,
    view: defineComponent({
      name: `ComplexSelector${name}`,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_props, {emit}) { return setup((label, value) => emit('action', label, value)); },
    }),
  };
}

function selector<T>(props: ComplexSelectorProps<T>, render: ComplexSelectorContent<T>, change?: (value: T) => void) {
  return h(ComplexSelector, {
    ...props,
    children: render as ComplexSelectorContent,
    'onUpdate:value': change as ((value: unknown) => void) | undefined,
  });
}
const supporting = (copy: string, secondary = true) =>
  h(Text, {type: 'supporting', color: secondary ? 'secondary' : undefined}, () => copy);
const choiceRow = (children: VNodeChild[]) => h(HStack, {gap: 2, wrap: 'wrap'}, {default: () => children});
function frame(children: () => VNodeChild) {
  return h(VStack, {gap: 4, style: wrapper}, {default: children});
}

function selectedFruit(value: FruitValue) { return `${value.fruit} · ${value.ripeness}`; }
function fruitGrid(value: FruitValue, change: (value: FruitValue) => void, close: () => void) {
  return h(ComplexSelectorStoryGrid, {value, onSelect: (next: FruitValue) => { change(next); close(); }});
}

function filtered(nodes: DestinationNode[], query: string): DestinationNode[] {
  return nodes.flatMap(node => {
    const children = node.children ? filtered(node.children, query) : undefined;
    const matches = node.label.toLowerCase().includes(query) || node.path.toLowerCase().includes(query);
    return matches || children?.length ? [{...node, children}] : [];
  });
}
function treeItems(nodes: DestinationNode[], value: DestinationValue, select: (value: DestinationValue) => void): TreeListItemData[] {
  return nodes.map(node => {
    const branch = Boolean(node.children?.length);
    return {
      id: node.id, label: node.label, description: node.path, isExpanded: branch,
      isSelected: !branch && node.id === value.id,
      endContent: node.kind === 'team' ? h(Token, {label: 'Team', size: 'sm', color: 'blue'}) : undefined,
      onClick: branch ? undefined : () => select({id: node.id, label: node.label, path: node.path}),
      children: branch ? treeItems(node.children ?? [], value, select) : undefined,
    };
  });
}

const TreeSearch = defineComponent({
  name: 'ComplexSelectorStoryTreeSearch',
  props: {
    label: {type: String, required: true},
    value: {type: Object as PropType<DestinationValue>, required: true},
    tree: {type: Array as PropType<DestinationNode[]>, required: true},
    placeholder: {type: String, required: true},
  },
  emits: {select: (_value: DestinationValue) => true},
  setup(props, {emit}) {
    const query = ref('');
    const items = computed(() => treeItems(filtered(props.tree, query.value.trim().toLowerCase()), props.value,
      value => emit('select', value)));
    return () => h(VStack, {gap: 3}, {default: () => [
      h('div', {style: {marginBlockEnd: 'var(--spacing-3)'}}, [
        h(TextInput, {
          label: `Search ${props.label}`, isLabelHidden: true, hasClear: true, value: query.value,
          placeholder: props.placeholder, onChange: (next: string) => { query.value = next; },
        }),
      ]),
      h('div', {style: {
        maxHeight: '280px', overflow: 'auto', border: 'var(--border-width) solid var(--color-border)',
        borderRadius: 'var(--radius-container)', padding: 'var(--spacing-1)',
      }}, [
        items.value.length ? h(TreeList, {items: items.value, density: 'compact'})
          : h('div', {role: 'status', style: {padding: 'var(--spacing-3)', textAlign: 'center', color: 'var(--color-text-secondary)'}},
            [supporting('No matching destinations.')]),
      ]),
      h('div', {style: separated}, [choiceRow([
        supporting('Current:'), h(Token, {label: props.value.path, size: 'sm', color: 'blue'}),
      ])]),
    ]});
  },
});

function treeExample(isCategory: boolean, action: Action) {
  const value = shallowRef<DestinationValue>(isCategory
    ? {id: 'produce-fruit-citrus', label: 'Citrus', path: 'Produce / Fruit / Citrus'}
    : {id: 'teams-design-systems-accessibility', label: 'Accessibility', path: '/Teams/Design systems/Accessibility'});
  return () => frame(() => [
    selector({
      label: isCategory ? 'Product category' : 'Project destination',
      description: isCategory ? 'Search or browse a category tree.' : 'Search and browse nested folders from one selector.',
      value: value.value, triggerLabel: value.value.path, contentXstyle: treeContent,
    }, (current, change, close) => h(TreeSearch, {
      label: isCategory ? 'categories' : 'destinations', value: current,
      tree: isCategory ? categoryTree : destinationTree,
      placeholder: isCategory ? 'Search categories' : 'Search folders or teams',
      onSelect: (next: DestinationValue) => { change(next); close(); },
    }), next => { value.value = next; action('Select', next); }),
    isCategory ? h(Button, {label: 'Save category', variant: 'primary'}) : null,
  ]);
}

type Density = 'Comfortable' | 'Compact';
function densityOptions(label: string, value: Density, change: (value: Density) => void, close: () => void) {
  return h(VStack, {gap: 3}, {default: () => [
    supporting(label),
    h(HStack, {gap: 2}, {default: () => (['Comfortable', 'Compact'] as const).map(option => h(Button, {
      key: option, label: option, size: 'sm', variant: option === value ? 'primary' : 'secondary',
      onClick: () => { change(option); close(); },
    }))}),
  ]});
}

const selectCompact: Fixture['play'] = async (canvas, signal) => {
  const document = canvas.ownerDocument;
  await document.fonts.ready;
  if (signal.aborted) return;
  const root = canvas.querySelector<HTMLElement>('.astryx-complex-selector[data-variant="secondary"]');
  if (!root) throw new Error('Secondary ComplexSelector root not found');
  const width = root.getBoundingClientRect().width;
  if (Math.abs(width - 190) >= 0.5) throw new Error(`Expected a 190px ComplexSelector, got ${width}px`);

  const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]');
  const labelId = trigger?.getAttribute('aria-labelledby');
  if (!trigger || !labelId || document.getElementById(labelId)?.textContent?.trim() !== 'View density') {
    throw new Error('View density combobox not found');
  }
  trigger.click();
  const compact = await waitForStoryElement(canvas, signal, () => {
    const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="View density"]');
    return Array.from(dialog?.querySelectorAll('button') ?? []).find(
      button => (button.getAttribute('aria-label') ?? button.textContent?.trim()) === 'Compact',
    );
  });
  compact.click();
  await waitForStoryElement(canvas, signal, () =>
    trigger.getAttribute('aria-expanded') === 'false' &&
    Math.abs(root.getBoundingClientRect().width - width) < 0.5 ? root : undefined,
  );
  trigger.blur();
};

const applySelection = () => h(Button, {label: 'Apply selection', size: 'sm'});
const auditCases: ComplexSelectorProps<string>[] = [
  {label: 'Empty small', value: '', size: 'sm'},
  {label: 'Selected medium', value: 'Design systems', triggerLabel: 'Design systems', 'data-testid': 'rtl-trigger'},
  {label: 'Long large', value: 'A long selected destination', size: 'lg',
    triggerLabel: 'A long selected destination that must truncate without widening the field'},
  {label: 'Ghost trigger', value: 'Compact', triggerLabel: 'Compact', variant: 'ghost', startIcon: 'viewColumns'},
  {label: 'Loading value', value: 'Saving', triggerLabel: 'Saving destination', isLoading: true},
  {label: 'Disabled value', value: 'Unavailable', triggerLabel: 'Unavailable', isDisabled: true},
  {label: 'Invalid required value', value: 'Needs attention', triggerLabel: 'Needs attention', isRequired: true,
    status: {type: 'error', message: 'Choose an available destination.'}},
  {label: 'Warning value', value: 'Draft destination', triggerLabel: 'Draft destination',
    status: {type: 'warning', message: 'This destination is archived.'}},
  {label: 'Successful value', value: 'Ready', triggerLabel: 'Ready',
    status: {type: 'success', message: 'Destination is available.'}},
  {label: 'Custom trigger selector', value: 'Custom', contentXstyle: {width: '220px'},
    renderTrigger: props => h(Button, {'data-testid': 'rtl-custom-trigger', label: 'Custom trigger',
      variant: 'secondary', ...props, onKeyDown: undefined})},
];

const stories: readonly Fixture[] = [
  story('FruitRipenessGrid', 'Fruit ripeness selector', action => {
    const value = shallowRef(fruitValue);
    return () => frame(() => selector({
      label: 'Fruit blend', description: 'Choose a fruit and ripeness level in one selector. Arrow down preserves the ripeness column.',
      value: value.value, triggerLabel: selectedFruit(value.value), contentXstyle: fruitContent,
    }, (current, change, close) => h('div', [
      h('div', {style: {marginBlockEnd: 'var(--spacing-3)'}}, [
        supporting('Pick a blend profile. The compact pills mirror a hover-rich selector while staying available to keyboard users.'),
      ]),
      fruitGrid(current, change, close),
      h('div', {style: separated}, [choiceRow([
        supporting('Try keyboard:'), supporting('↓ from Apple J lands on Pear J.', false),
      ])]),
    ]), next => { value.value = next; action('Select', next); }));
  }),
  story('TreeListWithSearch', 'Tree list with search', action => treeExample(false, action)),
  story('TreeListWithSearchAboveAppBar', 'Tree list with search above an app bar', action => {
    const render = treeExample(false, action);
    return () => h(LayerProvider, {inset: {blockEnd: 80}}, {default: () => h('div', {
      style: {display: 'grid', placeItems: 'center', minBlockSize: '100dvh'},
    }, [
      render(),
      h('div', {'aria-hidden': 'true', style: {
        position: 'fixed', insetInline: 0, insetBlockEnd: 0, blockSize: '80px',
        backgroundColor: 'var(--color-background-muted)',
        borderBlockStart: 'var(--border-width) solid var(--color-border)',
      }}),
    ])});
  }, {layout: 'fullscreen'}),
  story('CategoryTreeSelector', 'Category tree selector', action => treeExample(true, action)),
  story('SecondaryVariant', 'Secondary toolbar trigger', action => {
    const density = ref<Density>('Comfortable');
    return () => h('div', {style: {...toolbar, width: 'max-content'}}, [
      h(Button, {label: 'Reset view', variant: 'secondary', size: 'sm', onClick: () => { density.value = 'Comfortable'; }}),
      selector({
        label: 'View density', isLabelHidden: true, variant: 'secondary', size: 'sm', width: 190,
        value: density.value, triggerLabel: `Density: ${density.value}`, startIcon: 'viewColumns',
        alignment: 'end', contentXstyle: toolbarContent,
      }, (value, change, close) => densityOptions('Choose how densely rows are displayed.', value, change, close),
      next => { density.value = next; action('Select', next); }),
      h(Button, {label: 'Share', variant: 'secondary', size: 'sm'}),
    ]);
  }, {play: selectCompact}),
  story('ControlledToolbarTrigger', 'Controlled toolbar trigger', action => {
    const density = ref<Density>('Comfortable');
    const open = ref(false);
    const handle = shallowRef<ComplexSelectorHandle | null>(null);
    return () => h('div', {style: toolbar}, [
      h(Button, {label: 'Open options externally', variant: 'ghost', size: 'sm', onClick: () => handle.value?.toggle()}),
      selector({
        label: 'View options', isLabelHidden: true, variant: 'ghost',
        value: density.value, triggerLabel: `Density: ${density.value}`, startIcon: 'viewColumns',
        alignment: 'end', contentXstyle: toolbarContent, handleRef: handle,
        onOpenChange: next => { open.value = next; action('Open changed', next); },
      }, (value, change, close) => densityOptions(
        'The selector owns visibility. An external control drives it imperatively via handleRef; choosing a density commits the value and closes the surface. onOpenChange reports every open and close, including the ones the selector performs itself.',
        value, change, close,
      ), next => { density.value = next; action('Select', next); }),
      h(Text, {type: 'supporting', color: 'secondary', 'data-testid': 'open-state'}, () => open.value ? 'open' : 'closed'),
    ]);
  }),
  story('AuditMatrix', 'Audit matrix', () => () =>
    h(VStack, {gap: 4, style: {width: 'min(720px, calc(100vw - 64px))'}, 'data-testid': 'audit-matrix'}, {
      default: () => auditCases.map(props => selector(props, applySelection)),
    })),
  story('DisabledWithMessage', 'Disabled with message', () => () => frame(() => selector({
    label: 'Fruit blend', value: fruitValue, triggerLabel: selectedFruit(fruitValue),
    isDisabled: true, disabledMessage: 'You need the Editor role to change this', contentXstyle: fruitContent,
  }, fruitGrid))),
];

export default stories;
