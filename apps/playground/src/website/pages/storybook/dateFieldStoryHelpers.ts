import {defineComponent, h, shallowRef, type Component, type CSSProperties, type VNodeChild} from 'vue';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

export const column: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};

// An unset hour format derives from the active locale in both time fields.
export const hourFormatControls = {
  argOptions: {hourFormat: ['locale', '12h', '24h']},
  argMappings: {hourFormat: value => value === '12h' || value === '24h' ? value : undefined},
} satisfies Pick<Fixture, 'argOptions' | 'argMappings'>;

const pickerPresentations = ['default', 'popover', 'bottom-sheet', 'native', 'adaptive-bottom-sheet', 'adaptive-native'] as const;
const defaultPickerArgument = (value: unknown) => value === 'default' ? undefined : value;
export function pickerSurfaceControls(hasTextInput = false): Pick<Fixture, 'argOptions' | 'argMappings'> {
  return {
    argOptions: {
      presentation: hasTextInput ? [...pickerPresentations, 'text-input'] : pickerPresentations,
      nativePicker: ['default', 'touch', 'always', 'never'],
    },
    argMappings: {presentation: defaultPickerArgument, nativePicker: defaultPickerArgument},
  };
}

export function authoredRangeFields(props: {min?: string; max?: string}): string[] {
  return (['min', 'max'] as const).filter(key => props[key] !== undefined);
}

const optionalBoundary = (value: unknown) => typeof value === 'string' ? value.trim() || undefined : value;
export const rangeFieldMappings = {min: optionalBoundary, max: optionalBoundary};

export function dateFieldStory(name: string, props: Record<string, unknown>, play?: Fixture['play']): Fixture {
  return {name, props, controlled: {onChange: 'value'}, play};
}

type FieldArgs = {label: string; value?: unknown};
export function dateFieldsStory<T extends FieldArgs>(
  name: string,
  component: Component,
  inputs: readonly T[],
  style: CSSProperties = column,
  isShared = false,
): Fixture {
  return {
    name,
    view: defineComponent({
      name: `${name}DateFields`,
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_, {emit}) {
        const values = inputs.map(input => shallowRef(input.value));
        return () => h('div', {style}, inputs.map((input, index) => {
          const value = values[isShared ? 0 : index];
          return h(component, {
            ...input,
            key: index,
            value: value.value,
            onChange: (next: unknown) => {
              value.value = next;
              emit('action', input.label, next);
            },
          });
        }));
      },
    }),
  };
}

export function dateFieldView(name: string, render: () => VNodeChild): Fixture {
  return {name, view: defineComponent({name: `${name}DateField`, setup: () => render})};
}

const controlStyle = {outline: '2px dashed #c800ff', outlineOffset: '3px'};
const containerStyle = {backgroundColor: 'rgba(0, 150, 255, 0.16)', padding: '8px', borderRadius: '8px'};
const grid = (gap: number): CSSProperties => ({display: 'grid', gap: `${gap}px`});
type StylePart = {name: string; caption: string; presentation?: string; context?: 'form' | 'group'};

export function dateFieldStylingStory(
  component: Component,
  fieldProps: Record<string, unknown> & {label: string},
  controlParts: readonly StylePart[],
  containerParts: readonly StylePart[],
): Fixture {
  function section(withContainer: boolean, parts: readonly StylePart[]) {
    return h('div', {style: grid(12)}, [
      h(Text, {type: 'label'}, () => withContainer ? 'containerStyle and controlStyle' : 'controlStyle'),
      ...parts.map(({name, caption, context, presentation}) => {
        const field = () => h(component, {
          ...fieldProps,
          ...(presentation && {presentation}),
          ...(context === 'group' && {isLabelHidden: true}),
          ...(withContainer && {containerStyle}),
          controlStyle,
        });
        const content = context === 'form'
          ? h(FormLayout, {direction: 'horizontal-labels'}, {default: field})
          : context === 'group'
            ? h(InputGroup, {label: `${fieldProps.label} group`}, {default: () => [h(InputGroupText, {}, () => 'At'), field()]})
            : field();
        const row = `${withContainer ? 'container' : 'control'}-${name}`;
        return h('div', {key: row, 'data-parts-row': row, style: grid(4)}, [
          h(Text, {type: 'supporting'}, () => caption), content,
        ]);
      }),
    ]);
  }
  return dateFieldView('StylingParts', () => h('div', {style: {...grid(24), maxWidth: '360px'}}, [
    section(false, controlParts), section(true, containerParts),
  ]));
}
