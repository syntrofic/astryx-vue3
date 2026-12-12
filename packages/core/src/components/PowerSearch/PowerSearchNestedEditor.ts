// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of NestedEditor from @astryxdesign/core@0.7.17 PowerSearchEditPopover.tsx.

import {defineComponent, h, shallowRef, type PropType, type VNode} from 'vue';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {HStack} from '../Stack';
import {Selector} from '../Selector';
import {TreeList, type TreeListItemData} from '../TreeList';
import PowerSearchValueEditor from './PowerSearchValueEditor.vue';
import {usePowerSearchStrings} from './PowerSearch.strings';
import type {FilterValue, PartialFilter, PowerSearchFilter} from './PowerSearch.types';
import type {InternalConfig} from './internalConfig';
import {resolveOperatorLabel} from './resolveOperatorLabel';

interface EditableFilter extends PartialFilter {
  readonly children?: readonly EditableFilter[];
}

type OperatorOption = {value: string; label: string};

function initialize(config: InternalConfig, filter: PowerSearchFilter): EditableFilter {
  const nested = config.getOperator(filter.field, filter.operator)?.value.type === 'nested';
  return {
    field: filter.field,
    operator: filter.operator,
    value: filter.value,
    children: nested && filter.value.type === 'nested'
      ? filter.value.value.map(item => initialize(config, item))
      : undefined,
  };
}

function toCompleteFilter(config: InternalConfig, filter: EditableFilter): PowerSearchFilter | undefined {
  const {field, operator, value} = filter;
  if (!field || !operator) return undefined;
  if (config.getOperator(field, operator)?.value.type !== 'nested') {
    return value == null ? undefined : {field, operator, value};
  }
  const children = completeChildren(config, filter.children ?? []);
  return children == null ? undefined : {field, operator, value: {type: 'nested', value: children}};
}

function completeChildren(config: InternalConfig, filters: readonly EditableFilter[]): PowerSearchFilter[] | undefined {
  const complete: PowerSearchFilter[] = [];
  for (const draft of filters) {
    const filter = toCompleteFilter(config, draft);
    if (filter == null) return undefined;
    complete.push(filter);
  }
  return complete.length > 0 ? complete : undefined;
}

function updateChildren(
  filters: readonly EditableFilter[],
  path: readonly number[],
  update: (items: readonly EditableFilter[]) => readonly EditableFilter[],
): readonly EditableFilter[] {
  if (path.length === 0) return update(filters);
  const [index, ...rest] = path;
  return filters.map((item, position) => position === index
    ? {...item, children: updateChildren(item.children ?? [], rest, update)}
    : item);
}

export const PowerSearchNestedEditor = defineComponent({
  name: 'PowerSearchNestedEditor',
  props: {
    config: {type: Object as PropType<InternalConfig>, required: true},
    partialFilter: {type: Object as PropType<PartialFilter>, required: true},
    operatorOptions: {type: Array as PropType<readonly OperatorOption[]>, required: true},
    maxMenuItems: Number,
    timezoneID: String,
    isReadOnly: Boolean,
    hasRootOperatorPicker: {type: Boolean, default: true},
  },
  emits: {
    operatorChange: (_key: string) => true,
    partialFilterChange: (_filter: PartialFilter) => true,
  },
  setup(props, {emit}) {
    const strings = usePowerSearchStrings();
    const {t} = strings;
    const initial = props.partialFilter.value;
    const filters = shallowRef<readonly EditableFilter[]>(
      initial?.type === 'nested' ? initial.value.map(item => initialize(props.config, item)) : [],
    );

    function change(
      path: readonly number[],
      update: (items: readonly EditableFilter[]) => readonly EditableFilter[],
    ): void {
      if (props.isReadOnly) return;
      filters.value = updateChildren(filters.value, path, update);
      const complete = completeChildren(props.config, filters.value);
      emit('partialFilterChange', {
        ...props.partialFilter,
        value: complete == null ? undefined : {type: 'nested', value: complete},
      });
    }

    function withField(field: string): EditableFilter {
      const operator = props.config.getDefaultOperator(field);
      return {
        field,
        operator: operator?.key,
        children: operator?.value.type === 'nested' ? [] : undefined,
      };
    }

    function addFilter(path: readonly number[]): void {
      const field = props.config.getVisibleFields()[0];
      if (field != null) change(path, items => [...items, withField(field.key)]);
    }

    function addAction(path: readonly number[], id: string): TreeListItemData {
      return {
        id,
        label: h(Button, {
          label: t('@astryx.powersearch.editor.addFilter'),
          variant: 'ghost',
          size: 'sm',
          onClick: () => addFilter(path),
        }),
      };
    }

    function buildRow(
      filter: EditableFilter,
      onChange: (next: EditableFilter) => void,
    ): VNode {
      const {config, isReadOnly} = props;
      const currentOperator = filter.operator == null ? undefined : config.getOperator(filter.field, filter.operator);
      const operatorValue = currentOperator?.value;
      const fieldOptions = config.getVisibleFields().map(field => ({value: field.key, label: field.label}));
      const operatorOptions = config.getVisibleOperators(filter.field).map(operator => ({
        value: operator.key,
        label: resolveOperatorLabel(operator, t),
      }));
      return h(HStack, {
        gap: 2,
        vAlign: 'center',
        class: 'astryx-power-search__edit-row astryx-power-search__nested-row',
      }, {
        default: () => [
          h('div', {class: 'astryx-power-search__nested-field'}, [
            h(Selector, {
              label: strings.editor.field,
              isLabelHidden: true,
              options: fieldOptions,
              value: filter.field,
              size: 'md',
              isDisabled: isReadOnly,
              onChange: (field: string | null) => {
                if (field != null) onChange(withField(field));
              },
            }),
          ]),
          operatorOptions.length === 0 ? null : h('div', {class: 'astryx-power-search__nested-operator'}, [
            h(Selector, {
              label: strings.editor.operator,
              isLabelHidden: true,
              options: operatorOptions,
              value: filter.operator,
              size: 'md',
              isDisabled: isReadOnly,
              onChange: (operator: string | null) => {
                if (operator == null) return;
                const nextValue = config.getOperator(filter.field, operator)?.value;
                onChange({
                  ...filter,
                  operator,
                  value: nextValue?.type === operatorValue?.type ? filter.value : undefined,
                  children: nextValue?.type === 'nested' ? (filter.children ?? []) : undefined,
                });
              },
            }),
          ]),
          operatorValue == null || operatorValue.type === 'nested' || operatorValue.type === 'empty'
            ? null
            : h('div', {class: 'astryx-power-search__nested-value'}, [
                h(PowerSearchValueEditor, {
                  key: `${filter.field}\u0000${filter.operator ?? ''}`,
                  config,
                  operatorValue,
                  filterValue: filter.value,
                  maxMenuItems: props.maxMenuItems,
                  timezoneID: props.timezoneID,
                  isDisabled: isReadOnly,
                  onChange: (value: FilterValue) => onChange({...filter, value}),
                }),
              ]),
        ],
      });
    }

    function buildItems(items: readonly EditableFilter[], path: readonly number[]): TreeListItemData[] {
      return items.map((item, index) => {
        const itemPath = [...path, index];
        const key = itemPath.join('-');
        const isNested = item.operator != null &&
          props.config.getOperator(item.field, item.operator)?.value.type === 'nested';
        const children = isNested ? buildItems(item.children ?? [], itemPath) : undefined;
        if (!props.isReadOnly) children?.push(addAction(itemPath, `${key}-add`));
        return {
          id: `filter-${key}`,
          isExpanded: true,
          children,
          label: buildRow(item, next => change(path, previous =>
            previous.map((entry, position) => position === index ? next : entry))),
          endContent: props.isReadOnly ? undefined : h(Button, {
            label: t('@astryx.powersearch.editor.removeFilter'),
            icon: h(Icon, {icon: 'close', size: 'sm'}),
            isIconOnly: true,
            variant: 'ghost',
            size: 'sm',
            onClick: () => change(path, previous => previous.filter((_, position) => position !== index)),
          }),
        };
      });
    }

    return () => {
      const {partialFilter, operatorOptions} = props;
      const children = buildItems(filters.value, []);
      if (!props.isReadOnly) children.push(addAction([], 'add-filter'));
      const label = props.hasRootOperatorPicker && operatorOptions.length > 1
        ? h('div', {class: 'astryx-power-search__edit-operator-selector'}, [
            h(Selector, {
              label: t('@astryx.powersearch.editor.groupOperator'),
              isLabelHidden: true,
              options: [...operatorOptions],
              value: partialFilter.operator,
              size: 'md',
              isDisabled: props.isReadOnly,
              onChange: (key: string | null) => {
                if (key != null) emit('operatorChange', key);
              },
            }),
          ])
        : operatorOptions.find(option => option.value === partialFilter.operator)?.label ??
          operatorOptions[0]?.label ?? strings.editor.group;
      return h(TreeList, {
        density: 'balanced',
        items: [{
          id: 'nested-root',
          label: h('div', {class: 'astryx-power-search__nested-root-label'}, [label]),
          isExpanded: true,
          children,
        }],
      });
    };
  },
});
