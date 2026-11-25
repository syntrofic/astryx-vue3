// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type PropType, type Ref, type VNode} from 'vue';
import {createReorderable} from '@syntrofic/core';
import {DateInput, type ISODateString} from '@syntrofic/core/DateInput';
import type {InputStatus} from '@syntrofic/core/Field';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {pixel, proportional, type ColumnWidth} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import type {ListInputColumn, ListInputRenderContext} from '@syntrofic/lab';
import {renderListInput} from './listInputStoryRender';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

type RecordID = {id: string};
type Touched = (id: string, column: string) => void;
function records<T extends RecordID>(initial: T[]) {
  const value = ref(initial) as Ref<T[]>;
  const touched = ref(new Set<string>());
  const field = (id: string, column: string) => JSON.stringify([id, column]);
  return {
    value,
    set(next: T[]) { value.value = next; },
    touch(id: string, column: string) { touched.value.add(field(id, column)); },
    wasTouched(id: string, column: string) { return touched.value.has(field(id, column)); },
    reorderable: createReorderable({
      onReorder: ({key, to}) => {
        const item = value.value.find(record => record.id === key);
        if (!item) return;
        const rest = value.value.filter(record => record.id !== key);
        rest.splice(to, 0, item);
        value.value = rest;
      },
    }),
  };
}
const id = () => crypto.randomUUID();
const keyOf = <T extends RecordID>(item: T) => item.id;
const error = (message: string): InputStatus => ({type: 'error', message});
function frame(child: VNode, width = 680) {
  return h('div', {style: {width: width + 'px', maxWidth: '100%'}}, [child]);
}
function vertical(children: VNode[]) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '32px'}}, children);
}
function fixture(name: string, setup: () => () => VNode, title?: string) {
  return story(name, setup, {title, layout: 'centered'});
}
function control<T>(context: ListInputRenderContext<T>) {
  const {label, isLabelHidden, status, statusVariant, isDisabled, isLoading} = context;
  return {label, isLabelHidden, status, statusVariant, isDisabled, isLoading};
}
type StringKey<T> = {[K in keyof T]-?: T[K] extends string ? K : never}[keyof T] & string;
type DateKey<T> = {[K in keyof T]-?: T[K] extends ISODateString | undefined ? K : never}[keyof T] & string;
type Option = {value: string; label: string};

function textColumn<T extends RecordID>(key: StringKey<T>, header: string, width: ColumnWidth,
  touch: Touched, extra?: {type?: 'email'; placeholder?: string}): ListInputColumn<T> {
  return {key, header, width, renderInput: context => h(TextInput, {
    ...control(context), ...extra, value: context.item[key] as string,
    onChange: value => context.updateItem({...context.item, [key]: value}, key),
    onBlur: () => touch(context.item.id, key),
  })};
}
function selectorColumn<T extends RecordID>(key: StringKey<T>, header: string, width: ColumnWidth,
  options: Option[], touch: Touched, placeholder?: string): ListInputColumn<T> {
  return {key, header, width, renderInput: context => h(Selector, {
    ...control(context), options, placeholder, value: context.item[key] as string,
    onChange: (value: string | null) => context.updateItem({...context.item, [key]: value ?? ''}, key),
    onBlur: () => touch(context.item.id, key),
  })};
}
function dateColumn<T extends RecordID>(key: DateKey<T>, header: string, width: ColumnWidth, touch: Touched,
  limits: {min?: ISODateString; max?: ISODateString}): ListInputColumn<T> {
  return {key, header, width, renderInput: context => h(DateInput, {
    ...control(context), ...limits, value: context.item[key] as ISODateString | undefined,
    onChange: value => context.updateItem({...context.item, [key]: value}, key),
    onBlur: () => touch(context.item.id, key),
  })};
}

type Tag = {id: string; color: string; label: string};
const colors = ['Blue', 'Green', 'Amber', 'Red', 'Purple'].map(label => ({label, value: label.toLowerCase()}));
const tags: Tag[] = [
  {id: 'tag-new', color: 'blue', label: 'New'},
  {id: 'tag-blocked', color: 'green', label: 'Blocked'},
  {id: 'tag-empty', color: 'amber', label: ''},
  {id: 'tag-review', color: 'purple', label: 'In review'},
];
const stressTags = Array.from({length: 25}, (_, index): Tag => ({
  id: 'stress-' + index, color: colors[index % colors.length]!.value,
  label: index % 5 ? `Tag ${index}` : `Extremely long tag label ${index} that has to wrap or truncate rather than widen the row past its container`,
}));
function setupTags({reorder = true, validate = false, stress = false, disabled, loading, status}: {
  reorder?: boolean; validate?: boolean; stress?: boolean; disabled?: boolean; loading?: boolean; status?: () => InputStatus | undefined;
} = {}) {
  const state = records(stress ? stressTags : validate ? tags : tags.slice(0, 3));
  const columns = [
    selectorColumn<Tag>('color', 'Color', proportional(1, {minWidth: 120}), colors, state.touch),
    textColumn<Tag>('label', 'Label', proportional(2, {minWidth: 200}), state.touch),
  ];
  return () => renderListInput({
    label: stress ? 'Tag options at volume' : 'Tag options',
    description: stress ? 'Twenty-five records, every fifth one carrying an over-long label.' : validate
      ? reorder
        ? 'Add at least five tags and drag rows to set their order. Field errors appear after the first blur.'
        : 'Add at least five tags. Items remain in the order they were added; field errors appear after the first blur.'
      : 'Each row keeps its colour and label.',
    value: state.value.value, onChange: state.set, getItemKey: keyOf,
    columns, createItem: () => ({id: id(), color: 'blue', label: ''}), itemName: 'tag',
    reorderable: reorder ? state.reorderable : undefined, isDisabled: disabled, isLoading: loading,
    status: validate && state.value.value.length < 5 ? error('Add at least five tag options.') : status?.(),
    getItemStatus: validate ? tag => {
      const label = tag.label.trim().toLowerCase();
      return (tag.color === 'green' && label === 'blocked') || (tag.color === 'red' && label === 'success')
        ? error(`“${tag.label}” cannot use ${tag.color}.`) : undefined;
    } : undefined,
    getFieldStatus: validate ? (tag, key) => key === 'label' && state.wasTouched(tag.id, key) && !tag.label.trim()
      ? error('Enter a label.') : undefined : undefined,
  });
}
function tagStory(name: string, options: Parameters<typeof setupTags>[0], title?: string) {
  return fixture(name, () => {
    const render = setupTags(options);
    return () => frame(render());
  }, title);
}
const Tags = defineComponent({
  props: {status: {type: Object as PropType<InputStatus>, default: undefined}},
  setup(props) {
    return setupTags({status: () => props.status});
  },
});

type Subscriber = {id: string; email: string};
const mailing = fixture('EmptyMailingList', () => {
  const state = records<Subscriber>([]);
  const hasChanged = ref(false);
  const columns = [textColumn<Subscriber>('email', 'Email address', proportional(1, {minWidth: 240}), state.touch,
    {type: 'email', placeholder: 'name@example.com'})];
  function valid(email: string) {
    const trimmed = email.trim();
    const at = trimmed.indexOf('@');
    const dot = trimmed.lastIndexOf('.');
    return at > 0 && dot > at + 1 && dot < trimmed.length - 1;
  }
  return () => frame(renderListInput({
    label: 'Mailing list',
    description: 'Start empty, add up to six addresses, and remove the final row to exercise focus restoration and required-list validation.',
    value: state.value.value, onChange(next) { state.set(next); hasChanged.value = true; },
    createItem: () => ({id: id(), email: ''}), getItemKey: keyOf, columns, itemName: 'subscriber', isRequired: true, maxItems: 6,
    status: hasChanged.value && !state.value.value.length ? error('Add at least one subscriber.') : undefined,
    getItemStatus(item) {
      const email = item.email.trim().toLowerCase();
      return email && state.value.value.some(other => other.id !== item.id && email === other.email.trim().toLowerCase())
        ? error('This address is already in the list.') : undefined;
    },
    getFieldStatus(item, key) {
      if (!state.wasTouched(item.id, key)) return;
      if (!item.email.trim()) return error('Enter an email address.');
      if (!valid(item.email)) return error('Enter a valid email address.');
    },
  }));
});

type Allocation = {id: string; team: string; percent: number | null};
const teams = ['Design', 'Engineering', 'Marketing', 'Operations'].map(label => ({label, value: label.toLowerCase()}));
const allocation = fixture('ExpenseAllocations', () => {
  const state = records<Allocation>([
    {id: 'allocation-design', team: 'design', percent: 35},
    {id: 'allocation-engineering', team: 'engineering', percent: 40},
    {id: 'allocation-marketing', team: 'marketing', percent: 15},
  ]);
  const columns: ListInputColumn<Allocation>[] = [
    selectorColumn<Allocation>('team', 'Team', proportional(2, {minWidth: 180}), teams, state.touch, 'Choose a team'),
    {key: 'percent', header: 'Allocation', width: pixel(132), renderInput: context => h(NumberInput, {
      ...control(context), value: context.item.percent, min: 0, max: 100, units: '%', isIntegerOnly: true,
      onBlur: () => state.touch(context.item.id, 'percent'),
      onChange: percent => context.updateItem({...context.item, percent}, 'percent'),
    })},
  ];
  return () => {
    const total = state.value.value.reduce((sum, row) => sum + (row.percent ?? 0), 0);
    return frame(renderListInput<Allocation>({
      label: 'Quarterly budget allocation', description: 'Assign each team once. The percentages across every row must total 100%.',
      value: state.value.value, onChange: state.set, getItemKey: keyOf, createItem: () => ({id: id(), team: '', percent: null}),
      columns, itemName: 'allocation', isRequired: true, maxItems: 4,
      status: total === 100 ? undefined : error(`Allocations must total 100%. Current total: ${total}%.`),
      getItemStatus(item) {
        if (item.team && state.value.value.some(other => other.id !== item.id && other.team === item.team)) return error('Each team can only appear once.');
      },
      getFieldStatus(item, key) {
        if (!state.wasTouched(item.id, key)) return;
        if (key === 'team' && !item.team) return error('Choose a team.');
        if (key === 'percent' && item.percent == null) return error('Enter an allocation.');
        if (key === 'percent' && item.percent != null && (item.percent < 0 || item.percent > 100)) return error('Use a value from 0 to 100.');
      },
    }));
  };
});

type Member = {id: string; fullName: string; relationship: string; dateOfBirth?: ISODateString};
const relations = [
  {value: 'spouse-or-partner', label: 'Spouse or partner'}, {value: 'child', label: 'Child'}, {value: 'parent', label: 'Parent'},
  {value: 'sibling', label: 'Sibling'}, {value: 'other-dependent', label: 'Other dependent'},
];
const declarationDate = '2026-08-05';
function family(name: string, width = 680) {
  return fixture(name, () => {
    const state = records<Member>([
      {id: 'member-jordan', fullName: 'Jordan Lee', relationship: 'spouse-or-partner', dateOfBirth: '1988-11-02'},
      {id: 'member-alexandria', fullName: 'Alexandria María de la Cruz', relationship: 'child', dateOfBirth: '2012-06-24'},
      {id: 'member-noah', fullName: 'Noah Lee', relationship: 'child', dateOfBirth: '2018-09-08'},
      {id: 'member-grace', fullName: 'Grace Lee', relationship: 'parent', dateOfBirth: '1958-04-17'},
    ]);
    const columns = [
      textColumn<Member>('fullName', 'Full legal name', proportional(2, {minWidth: 200}), state.touch),
      selectorColumn<Member>('relationship', 'Relationship', proportional(1.25, {minWidth: 160}), relations, state.touch, 'Choose relationship'),
      dateColumn<Member>('dateOfBirth', 'Date of birth', pixel(176), state.touch, {max: declarationDate}),
    ];
    return () => frame(renderListInput({
      label: 'Family member declaration',
      description: 'Declare each immediate family member, their relationship to you, and their date of birth.',
      value: state.value.value, onChange: state.set, getItemKey: keyOf,
      createItem: (): Member => ({id: id(), fullName: '', relationship: ''}), columns, itemName: 'family member', isRequired: true,
      getItemStatus(item, index) {
        const normalized = item.fullName.trim().toLowerCase();
        if (!normalized || !item.dateOfBirth) return;
        if (state.value.value.findIndex(row => row.fullName.trim().toLowerCase() === normalized && row.dateOfBirth === item.dateOfBirth) !== index) {
          return error('This family member appears more than once.');
        }
      },
      getFieldStatus(item, key) {
        if (!state.wasTouched(item.id, key)) return;
        if (key === 'fullName' && !item.fullName.trim()) return error('Enter a full legal name.');
        if (key === 'relationship' && !item.relationship) return error('Choose a relationship.');
        if (key === 'dateOfBirth' && !item.dateOfBirth) return error('Choose a date of birth.');
        if (key === 'dateOfBirth' && item.dateOfBirth && item.dateOfBirth > declarationDate) return error('Date of birth cannot be in the future.');
      },
    }), width);
  });
}

type Leg = {id: string; destination: string; departureDate?: ISODateString};
const itinerary = fixture('ResponsiveItinerary', () => {
  const state = records<Leg>([
    {id: 'leg-montreal', destination: 'Montréal–Pierre Elliott Trudeau International Airport', departureDate: '2026-09-12'},
    {id: 'leg-reykjavik', destination: 'Reykjavík', departureDate: '2026-09-16'},
    {id: 'leg-copenhagen', destination: 'Copenhagen', departureDate: '2026-09-20'},
  ]);
  const columns = [
    textColumn<Leg>('destination', 'Destination', proportional(3, {minWidth: 200}), state.touch),
    dateColumn<Leg>('departureDate', 'Departure', proportional(2, {minWidth: 180}), state.touch,
      {min: '2026-09-01', max: '2026-12-31'}),
  ];
  return () => frame(renderListInput({
    label: 'Multi-city itinerary',
    description: 'At this width, each leg stacks its two fields while keeping reorder and remove controls available.',
    value: state.value.value, onChange: state.set, getItemKey: keyOf, columns,
    createItem: (): Leg => ({id: id(), destination: ''}), itemName: 'leg', reorderable: state.reorderable, isRequired: true,
    getItemStatus(item, index) {
      const previous = state.value.value[index - 1]?.departureDate;
      if (previous && item.departureDate && item.departureDate < previous) return error('Departure dates must follow the itinerary order.');
    },
    getFieldStatus(item, key) {
      if (!state.wasTouched(item.id, key)) return;
      if (key === 'destination' && !item.destination.trim()) return error('Enter a destination.');
      if (key === 'departureDate' && !item.departureDate) return error('Choose a departure date.');
    },
  }), 360);
});

const neutral: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
function pane(label: string, mode: 'light' | 'dark', children: () => VNode[]) {
  return h(Theme, {theme: neutral, mode}, {default: () => h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px', borderRadius: '8px',
    backgroundColor: 'var(--color-background-body)',
  }}, [h(Text, {weight: 'bold'}, {default: () => label}), ...children()])});
}

export default [
  tagStory('TagOptions', {validate: true}),
  tagStory('NonReorderable', {validate: true, reorder: false}, 'Non-reorderable'),
  mailing, allocation, family('FamilyMemberDeclaration'), family('ResponsiveFamilyMemberDeclaration', 600), itinerary,
  tagStory('Disabled', {disabled: true}), tagStory('Loading', {loading: true}),
  fixture('ValidationStatuses', () => () => frame(vertical([
    h(Tags, {status: error('Add at least five tag options.')}),
    h(Tags, {status: {type: 'warning', message: 'Two tags share a colour, which may be hard to tell apart.'}}),
    h(Tags, {status: {type: 'success', message: 'All tag options are valid.'}}),
  ]))),
  tagStory('Stress', {stress: true}),
  fixture('ThemeMatrix', () => () => frame(vertical([
    pane('Light', 'light', () => [h(Tags)]),
    pane('Dark', 'dark', () => [h(Tags), pane('Light nested inside dark', 'light', () => [
      h(Tags, {status: error('Add at least five tags.')}),
    ])]),
  ]))),
] satisfies readonly Fixture[];
