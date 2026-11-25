// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, shallowRef, type CSSProperties, type VNode} from 'vue';
import {FileInput, type FileInputProps} from '@syntrofic/core/FileInput';
import type {Fixture} from './storyCatalog';

type Files = FileInputProps['value'];
type Field = Omit<FileInputProps, 'value' | 'onChange'>;
type Report = (files: Files) => void;

const fiveMB = 5 * 1024 * 1024;
const browse = 'Drag files here or click to browse';
const error = {type: 'error', message: 'File must be under 10MB'} as const;

function control(props: Field, report: Report, initial: Files = null) {
  const value = shallowRef(initial);
  return (overrides: Record<string, unknown> = {}) => h(FileInput, {
    ...props, ...overrides, value: value.value,
    onChange(files: Files) {
      value.value = files;
      report(files);
    },
  });
}

function story(name: string, setup: (report: Report, attrs: Record<string, unknown>) => () => VNode, props?: Field): Fixture {
  return {
    name,
    props: props && {...props},
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        return setup(files => {
          const selected = Array.isArray(files) ? files.map(file => file.name) : files?.name ?? null;
          emit('action', 'Files changed', selected);
        }, attrs);
      },
    }),
  };
}

const fileInputControls = {
  placeholder: undefined, description: undefined, accept: undefined, disabledMessage: undefined,
  labelTooltip: undefined, status: undefined, isLabelHidden: false, isMultiple: false,
  isOptional: false, isRequired: false, isDisabled: false, isLoading: false, mode: 'input',
} satisfies Partial<Field>;

function single(name: string, props: Field): Fixture {
  const defaults = {...fileInputControls, ...props};
  const fixture = story(name, (report, attrs) => {
    const render = control(defaults, report);
    return () => render(attrs);
  }, defaults);
  return {...fixture, fullscreenArgs: ['label', ...Object.keys(fileInputControls)]};
}

function matrix(name: string, props: Field[], style: CSSProperties): Fixture {
  return story(name, report => {
    const fields = props.map(field => control(field, report));
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px', ...style}},
      fields.map(render => render()),
    );
  });
}

interface AuditCase {
  id: string;
  value?: File;
  props: Field;
}

function auditCases(): AuditCase[] {
  const resume = new File(['audit'], 'resume.pdf', {type: 'application/pdf'});
  const long = new File(['audit'], 'quarterly-financial-report-final-revised-approved-2026-q3-v12.pdf', {type: 'application/pdf'});
  const input = {label: 'Resume', mode: 'input'} as const;
  const dropzone = {label: 'Attachments', mode: 'dropzone'} as const;
  const tooltip = {status: error, statusVariant: 'tooltip'} as const;

  return [
    {id: 'input-empty', props: input},
    {id: 'input-selected', props: input, value: resume},
    {id: 'input-long-name', props: {...input, label: 'Report'}, value: long},
    {id: 'input-error-attached', props: {...input, status: error}},
    {id: 'input-error-tooltip', props: {...input, ...tooltip}},
    {id: 'input-loading-error-tooltip', props: {...input, ...tooltip, isLoading: true}, value: resume},
    {id: 'dropzone-empty', props: dropzone},
    {id: 'dropzone-selected', props: dropzone, value: resume},
    {id: 'dropzone-long-name', props: dropzone, value: long},
    {id: 'dropzone-error-attached', props: {...dropzone, status: error, statusVariant: 'attached'}},
    {id: 'dropzone-error-detached', props: {...dropzone, status: error, statusVariant: 'detached'}},
    {id: 'dropzone-error-tooltip', props: {...dropzone, ...tooltip}},
    {id: 'dropzone-selected-error-tooltip', props: {...dropzone, ...tooltip}, value: resume},
    {id: 'dropzone-loading-error-tooltip', props: {...dropzone, ...tooltip, isLoading: true}},
    {id: 'dropzone-loading', props: {...dropzone, isLoading: true}},
  ];
}

const fixtures: readonly Fixture[] = [
  single('Default', {label: 'Upload file', placeholder: browse}),
  single('WithDescription', {label: 'Resume', description: 'Upload your resume in PDF or Word format. Max 5MB.', accept: '.pdf,.doc,.docx'}),
  single('MultipleFiles', {label: 'Attachments', isMultiple: true, description: 'Upload up to 10 files. Max 5MB each.', maxFiles: 10, maxSize: fiveMB}),
  single('ImagesOnly', {label: 'Profile photo', accept: 'image/png,image/jpeg', description: 'PNG or JPEG, max 2MB.', maxSize: 2 * 1024 * 1024}),
  single('DropzoneMode', {label: 'Upload files', mode: 'dropzone', placeholder: browse}),
  single('Required', {label: 'Supporting document', isRequired: true}),
  single('Optional', {label: 'Cover letter', isOptional: true}),
  single('Disabled', {label: 'Upload locked', isDisabled: true, placeholder: 'Upload is currently disabled'}),
  single('DisabledWithMessage', {label: 'Resume', isDisabled: true, disabledMessage: 'Uploads are locked until your profile is verified', placeholder: 'Upload is currently disabled'}),
  single('Loading', {label: 'Uploading...', isLoading: true}),
  single('WithErrorStatus', {label: 'Upload document', status: error}),
  single('WithSuccessStatus', {label: 'Upload document', status: {type: 'success', message: 'File uploaded successfully'}}),
  single('WithTooltip', {label: 'Tax documents', labelTooltip: 'Upload W-2 forms, 1099s, or other tax-related documents.'}),
  matrix('AllVariations', [
    {label: 'Default (input mode)'},
    {label: 'Dropzone with constraints', mode: 'dropzone', isMultiple: true, accept: 'image/*', maxSize: fiveMB, maxFiles: 5, description: 'Up to 5 images, max 5MB each'},
    {label: 'Dropzone mode', mode: 'dropzone', placeholder: browse},
    {label: 'Disabled', isDisabled: true},
    {label: 'With error', status: {type: 'error', message: 'Please upload a valid file'}},
  ], {maxWidth: '400px'}),
  matrix('StatusVariantComparison', [
    {label: 'Attached (default)', status: error},
    {label: 'Detached', status: error, statusVariant: 'detached'},
  ], {width: '320px'}),
  story('AuditMatrix', report => {
    const fields = auditCases().map(({id, value, props}) => ({id, render: control(props, report, value)}));
    return () => h('div', {
      style: {display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '24px', width: '100%', padding: '16px', boxSizing: 'border-box'},
    }, fields.map(({id, render}) =>
      h('div', {key: id, 'data-audit-case': id, style: {minWidth: 0}}, [render()]),
    ));
  }),
];

export default fixtures;
