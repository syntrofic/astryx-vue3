// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from Astryx v0.7.17 Core/TimeInput stories.

import {nextTick} from 'vue';
import {TimeInput, type TimeInputProps} from '@syntrofic/core/TimeInput';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {authoredRangeFields, column, dateFieldsStory, dateFieldStory, dateFieldStylingStory, hourFormatControls,
  pickerSurfaceControls, rangeFieldMappings} from './dateFieldStoryHelpers';

type TimeArgs = Omit<TimeInputProps, 'value' | 'min' | 'max'> & {value?: string; min?: string; max?: string};
const timeControls = {
  value: undefined, size: 'md', placeholder: undefined, description: undefined, disabledMessage: undefined,
  isLabelHidden: false, isOptional: false, isRequired: false, isDisabled: false,
  hasSeconds: false, hasClear: false, increment: 1,
} satisfies Partial<TimeArgs>;
const surfaceControls = pickerSurfaceControls(true);
const story = (name: string, props: TimeArgs, play?: Fixture['play']): Fixture => ({
  ...dateFieldStory(name, {
    ...timeControls, ...props, hourFormat: props.hourFormat ?? 'locale',
    presentation: props.presentation ?? 'default', nativePicker: props.nativePicker ?? 'default',
  }, play),
  argOptions: {...hourFormatControls.argOptions, ...surfaceControls.argOptions},
  argMappings: {...hourFormatControls.argMappings, ...surfaceControls.argMappings, ...rangeFieldMappings},
  fullscreenArgs: ['label', ...Object.keys(timeControls), ...authoredRangeFields(props)],
});

function storyInput(canvas: HTMLElement, signal: AbortSignal) {
  return waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLInputElement>('input[type="text"], input[type="time"]'),
  );
}

function pressTimeArrow(input: HTMLInputElement, key: 'ArrowUp' | 'ArrowDown', isComposing = false) {
  const view = input.ownerDocument.defaultView;
  if (!view) throw new Error('Missing TimeInput canvas window');
  input.dispatchEvent(new view.KeyboardEvent('keydown', {key, isComposing, bubbles: true, cancelable: true}));
}

const normalizeTimeText = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim();
const replayTypedDraft: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await storyInput(canvas, signal);
  // WithValue keeps its adaptive native picker on devices that supply one.
  if (input.type === 'time' || input.readOnly) return;
  const view = input.ownerDocument.defaultView;
  if (!view) throw new Error('Missing TimeInput canvas window');
  input.focus();
  input.value = '2:35 PM';
  input.dispatchEvent(new view.Event('input', {bubbles: true}));
  await nextTick();
  if (signal.aborted) return;
  pressTimeArrow(input, 'ArrowUp');
  await waitForStoryElement(canvas, signal, () => normalizeTimeText(input.value) === '2:36 PM' ? input : undefined);
  input.blur();
  await nextTick();
  await waitForStoryElement(canvas, signal, () => normalizeTimeText(input.value) === '2:36 PM' ? input : undefined);
};

const replayIncrement: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await storyInput(canvas, signal);
  input.focus();
  const start = input.value;
  pressTimeArrow(input, 'ArrowUp', true);
  // Read after Vue processes any incorrectly committed value.
  await nextTick();
  if (signal.aborted) return;
  if (input.value !== start) throw new Error('The time changed while the key was composing');
  for (const [key, expected] of [['ArrowUp', '9:15 AM'], ['ArrowDown', '9:00 AM']] as const) {
    pressTimeArrow(input, key);
    await waitForStoryElement(canvas, signal, () => {
      const live = canvas.ownerDocument.querySelectorAll(
        '[data-astryx-live-region="polite"], [data-astryx-modal-live-region="polite"]',
      );
      return normalizeTimeText(input.value) === expected &&
        Array.from(live).some(region => normalizeTimeText(region.textContent)?.includes(expected)) ? input : undefined;
    });
  }
};
const hours = {min: '09:00', max: '17:00', description: 'Business hours: 9 AM - 5 PM'};
const businessHoursError = {type: 'error', message: 'Must be during business hours'} as const;

const inputPart = {name: 'text-input', caption: 'presentation="text-input"', presentation: 'text-input'};
const formPart = {name: 'form-layout', caption: 'horizontal-labels FormLayout', context: 'form'} as const;
const groupPart = {name: 'input-group', caption: 'InputGroup', context: 'group'} as const;

const stories: readonly Fixture[] = [
  story('Default', {label: 'Time', placeholder: 'Select a time', value: undefined}),
  story('WithValue', {label: 'Meeting time', value: '14:30'}, replayTypedDraft),
  dateFieldsStory<TimeArgs>('NativePickerModes', TimeInput, [
    {label: "presentation='adaptive-native' (default)", presentation: 'adaptive-native', value: '14:30',
      description: 'Native picker on a coarse primary pointer; Astryx typed field on a fine pointer'},
    {label: "presentation='native'", presentation: 'native',
      description: 'Native picker wherever input type=time is compatible'},
    {label: "presentation='adaptive-bottom-sheet'", presentation: 'adaptive-bottom-sheet',
      description: 'Astryx bottom sheet on a coarse primary pointer; Astryx typed field on a fine pointer'},
    {label: "presentation='text-input'", presentation: 'text-input',
      description: 'Astryx typed field on every pointer type'},
  ], column, true),
  story('TwentyFourHourFormat', {label: 'Time (24h)', value: '14:30', hourFormat: '24h'}),
  story('WithSeconds', {label: 'Precise time', value: '14:30:45', hasSeconds: true}),
  story('WithClearButton', {label: 'Start time', value: '09:00', hasClear: true}),
  story('WithDescription', {label: 'Alarm time', description: 'When should we wake you up?', placeholder: 'Set alarm time', value: undefined}),
  story('WithMinMax', {label: 'Appointment time', ...hours, placeholder: 'Select appointment time', value: undefined}),
  story('BottomSheetWithMinMax', {label: 'Appointment time', ...hours, presentation: 'bottom-sheet', value: '10:00'}),
  story('BottomSheetWheels', {label: 'Alarm', presentation: 'bottom-sheet', value: '11:58'}),
  story('WithIncrement', {label: 'Time slot', value: '09:00', increment: 15, description: 'Use arrow keys to change by 15 minutes'}, replayIncrement),
  story('Optional', {label: 'Preferred time', isOptional: true, placeholder: 'Select a time (optional)', value: undefined}),
  story('Required', {label: 'Start time', isRequired: true, placeholder: 'Select a start time', value: undefined}),
  story('Disabled', {label: 'Locked time', isDisabled: true, value: '10:00'}),
  story('DisabledWithMessage', {label: 'Start time', isDisabled: true, disabledMessage: 'You need the Editor role to change this', value: undefined}),
  story('SmallSize', {label: 'Time', size: 'sm', placeholder: 'Select a time', value: undefined}),
  story('WithErrorStatus', {label: 'Event time', value: '22:00', status: {type: 'error', message: 'Time must be during business hours'}}),
  story('WithWarningStatus', {label: 'Meeting time', value: '07:00', status: {type: 'warning', message: 'Early morning meeting - are you sure?'}}),
  story('WithSuccessStatus', {label: 'Scheduled time', value: '10:00', status: {type: 'success', message: 'Time slot is available'}}),
  dateFieldsStory<TimeArgs>('AllVariations', TimeInput, [
    {label: 'Default (12h)', placeholder: 'Select a time'},
    {label: '24-hour format', value: '14:30', hourFormat: '24h'},
    {label: 'With seconds', value: '09:15:30', hasSeconds: true},
    {label: 'With clear button', hasClear: true, placeholder: 'Select a time'},
    {label: 'With description', description: 'Pick your preferred time', placeholder: 'Select a time'},
    {label: 'Disabled', value: '10:00', isDisabled: true},
    {label: 'With error', value: '22:00', status: {type: 'error', message: 'Invalid time selection'}},
  ], {...column, maxWidth: '300px'}),
  dateFieldsStory<TimeArgs>('StatusVariantComparison', TimeInput, [
    {label: 'Attached (default)', value: '22:00', status: businessHoursError},
    {label: 'Detached', value: '22:00', status: businessHoursError, statusVariant: 'detached'},
  ], {...column, gap: '24px', width: '280px'}),
  dateFieldStylingStory(TimeInput, {label: 'Start time'}, [
    inputPart,
    {name: 'native', caption: 'presentation="native"', presentation: 'native'},
    {name: 'bottom-sheet', caption: 'presentation="bottom-sheet"', presentation: 'bottom-sheet'},
    formPart,
    groupPart,
  ], [inputPart, formPart, groupPart]),
];

export default stories;
