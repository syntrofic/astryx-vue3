// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType, type VNodeChild} from 'vue';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Field} from '@syntrofic/core/Field';
import {FormLayout, type FormLayoutProps} from '@syntrofic/core/FormLayout';
import {Selector} from '@syntrofic/core/Selector';
import {Switch} from '@syntrofic/core/Switch';
import {Text} from '@syntrofic/core/Text';
import {TextInput, type TextInputProps} from '@syntrofic/core/TextInput';
import {overlayStory, type OverlayStoryAction} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

const directions = ['vertical', 'horizontal', 'horizontal-labels'] as const;
const zoneOptions = [
  {label: 'Pacific Time', value: 'America/Los_Angeles'}, {label: 'Eastern Time', value: 'America/New_York'}, {label: 'UTC', value: 'UTC'},
];
const contact = 'jane@example.com';

function layout(fields: () => VNodeChild, props: FormLayoutProps & Record<string, unknown> = {}) {
  return h(FormLayout, props, {default: fields});
}

function useField(label: string, action: OverlayStoryAction, initial = '', props: Partial<TextInputProps> = {}) {
  const value = ref(initial);
  return {
    value,
    render: () => h(TextInput, {...props, label, value: value.value,
      onChange: (next: string) => { value.value = next; action(label, next); }}),
  };
}

function adjustable(
  name: string, title: string, direction: typeof directions[number],
  fields: (action: OverlayStoryAction) => () => VNodeChild, play?: Fixture['play'],
): Fixture {
  return {
    name, title, props: {direction}, argOptions: {direction: directions}, play,
    view: defineComponent({
      name: `${name}FormLayoutStory`,
      props: {direction: String as PropType<typeof directions[number]>},
      emits: {action: (_label: string, _value: unknown) => true},
      setup(props, {emit}) {
        const render = fields((label, value) => emit('action', label, value));
        return () => layout(render, {direction: props.direction});
      },
    }),
  };
}

const labelStoryReplay: NonNullable<Fixture['play']> = canvas => {
  const root = canvas.querySelector<HTMLElement>('[data-direction="horizontal-labels"]');
  const view = canvas.ownerDocument.defaultView;
  if (!root || !view || root.children.length !== 3) throw new Error('Expected three horizontal-label fields');
  const collapsed = view.matchMedia('(max-width: 480px)').matches;
  const rtl = view.getComputedStyle(root).direction === 'rtl';
  const width = root.getBoundingClientRect().width;
  for (const field of root.children) {
    const label = field.children[0]?.getBoundingClientRect();
    const control = field.children[1]?.children[0]?.getBoundingClientRect();
    if (!label || !control) throw new Error('Missing a field label or control');
    if (collapsed ? Math.abs(control.width - width) >= 0.5 : rtl ? label.left < control.right : label.right > control.left) {
      throw new Error('Field geometry differs from its layout direction');
    }
  }
};

const auditLayoutReplay: NonNullable<Fixture['play']> = canvas => {
  const document = canvas.ownerDocument;
  const view = document.defaultView;
  const layouts = Array.from(canvas.querySelectorAll<HTMLElement>('[data-audit-layout]'));
  if (!view || layouts.length !== 4) throw new Error('Expected four FormLayout states');
  const maxWidth = document.documentElement.clientWidth + 1;
  for (const root of layouts) {
    const box = root.getBoundingClientRect();
    if (!root.dataset.direction || !root.classList.contains('astryx-form-layout') || box.width <= 0 || box.left < 0 || box.right > maxWidth) {
      throw new Error(`Invalid FormLayout bounds for ${root.dataset.auditLayout}`);
    }
  }
  const [, horizontal, horizontalLabels, requiredDefault] = layouts;
  const [first, second] = Array.from(horizontal.children, field => field.getBoundingClientRect());
  if (!first || !second) throw new Error('Missing horizontal audit fields');
  const rtl = view.getComputedStyle(horizontal).direction === 'rtl';
  if (rtl ? first.left <= second.left : first.left >= second.left) throw new Error('Horizontal layout is not in logical order');
  const display = view.matchMedia('(max-width: 480px)').matches ? 'flex' : 'grid';
  if (view.getComputedStyle(horizontalLabels).display !== display) throw new Error('Wrong layout at the mobile breakpoint');
  if (requiredDefault.querySelectorAll('[aria-required="true"]').length !== 1 || document.documentElement.scrollWidth > maxWidth) {
    throw new Error('Required-default layout or page width differs from the expected state');
  }
};

function optionality(name: string, defaultOptionality: 'optional' | 'required', labels: string[]): Fixture {
  return overlayStory(name, action => {
    const fields = labels.map(label => useField(label, action, '', {
      isOptional: label === 'Nickname', isRequired: label === 'Email',
    }));
    return () => layout(() => fields.map(field => field.render()), {defaultOptionality});
  }, {title: `Default Optionality — ${defaultOptionality === 'optional' ? 'Optional' : 'Required'}`});
}

const stories: readonly Fixture[] = [
  adjustable('Vertical', 'Vertical (Default)', 'vertical', action => {
    const fields = ['Name', 'Email', 'Bio'].map(label => useField(label, action));
    return () => fields.map(field => field.render());
  }),
  adjustable('Horizontal', 'Horizontal', 'horizontal', action => {
    const fields = ['First Name', 'Last Name'].map(label => useField(label, action));
    return () => fields.map(field => field.render());
  }),
  adjustable('HorizontalLabels', 'Horizontal Labels (Settings)', 'horizontal-labels', action => {
    const name = useField('Display Name', action, 'Jane Doe');
    const email = useField('Email', action, contact);
    const timezone = ref<string | null>('America/Los_Angeles');
    return () => [name.render(), email.render(), h(Selector, {label: 'Timezone', value: timezone.value, options: zoneOptions,
      onChange: (next: string | null) => { timezone.value = next; action('Timezone', next); }})];
  }, labelStoryReplay),
  overlayStory('MixedControls', action => {
    const name = useField('Name', action);
    const role = ref<string | null>('viewer');
    return () => layout(() => [
      name.render(), h(Selector, {label: 'Role', value: role.value,
        options: ['Viewer', 'Editor', 'Admin'].map(label => ({label, value: label.toLowerCase()})),
        onChange: (next: string | null) => { role.value = next; action('Role', next); }}),
      h(Field, {label: 'Notifications', inputID: 'notif-group'}, {default: () => h('div', {
        id: 'notif-group', style: {display: 'flex', flexDirection: 'column', gap: '4px'},
      }, ['Email', 'SMS', 'Push'].map(label => h('label', {key: label, style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [
        h('input', {type: 'checkbox', defaultChecked: label !== 'SMS'}), ` ${label}`,
      ])))}),
    ]);
  }, {title: 'Mixed Controls'}),
  overlayStory('Nested', action => {
    const name = ['First Name', 'Last Name'].map(label => useField(label, action));
    const email = useField('Email', action);
    const address = ['City', 'State', 'ZIP'].map(label => useField(label, action));
    return () => layout(() => [layout(() => name.map(field => field.render()), {direction: 'horizontal'}), email.render(),
      layout(() => address.map(field => field.render()), {direction: 'horizontal'})]);
  }, {title: 'Nested Layouts'}),
  overlayStory('InDialog', action => {
    const name = useField('Name', action, 'Jane Doe');
    const email = useField('Email', action, contact);
    const buttonStyle = {padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '14px'};
    return () => h('div', {style: {border: '1px solid #ddd', borderRadius: '8px', maxWidth: '480px', overflow: 'hidden'}}, [
      h('div', {style: {padding: '16px', borderBottom: '1px solid #eee'}}, [h(Text, {type: 'label'}, () => 'Edit Profile')]),
      h('div', {style: {padding: '16px'}}, [h('form', {id: 'edit-profile', onSubmit: (event: SubmitEvent) => {
        event.preventDefault();
        action('Save', {name: name.value.value, email: email.value.value});
        (event.currentTarget as HTMLFormElement).ownerDocument.defaultView?.alert(`Saved: ${name.value.value}, ${email.value.value}`);
      }}, [layout(() => [name.render(), email.render()])])]),
      h('div', {style: {display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '16px', borderTop: '1px solid #eee'}}, [
        h('button', {type: 'button', style: {...buttonStyle, backgroundColor: '#F1F4F7', color: '#0A1317'}}, 'Cancel'),
        h('button', {type: 'submit', form: 'edit-profile', style: {...buttonStyle, backgroundColor: '#0064E0', color: '#fff'}}, 'Save'),
      ]),
    ]);
  }, {title: 'In a Dialog'}),
  optionality('DefaultOptionalityOptional', 'optional', ['Bio', 'Nickname', 'Email']),
  optionality('DefaultOptionalityRequired', 'required', ['Name', 'Email', 'Nickname']),
  overlayStory('DefaultOptionalityRequiredChoices', action => {
    const name = useField('Name', action);
    const subscribe = ref(false);
    const dark = ref(false);
    const topics = ref<string[]>([]);
    const terms = ref(false);
    return () => layout(() => [
      name.render(), h(CheckboxInput, {label: 'Subscribe to the newsletter', value: subscribe.value,
        onChange: (next: boolean) => { subscribe.value = next; action('Subscribe to the newsletter', next); }}),
      h(Switch, {label: 'Dark mode', value: dark.value, onChange: (next: boolean) => { dark.value = next; action('Dark mode', next); }}),
      h(CheckboxList, {label: 'Topics', value: topics.value, onChange: (next: string[]) => { topics.value = next; action('Topics', next); }}, {
        default: () => ['Design', 'Code'].map(label => h(CheckboxListItem, {key: label, label, value: label.toLowerCase()})),
      }),
      h(CheckboxInput, {label: 'Accept the terms', value: terms.value, isRequired: true,
        onChange: (next: boolean) => { terms.value = next; action('Accept the terms', next); }}),
    ], {defaultOptionality: 'required'});
  }, {title: 'Default Optionality — Required, choice controls'}),
  overlayStory('AuditMatrix', () => () => {
    const input = (label: string, value: string, isOptional = false) => h(TextInput, {label, value, isOptional, onChange: () => {}});
    const title = (name: string) => h(Text, {type: 'label'}, () => name);
    return h('div', {'data-form-layout-audit': 'matrix'}, [
      title('Vertical'), layout(() => [input('Name', 'Ada Lovelace'), input('Email', 'ada.lovelace@example.com')], {'data-audit-layout': 'vertical'}),
      title('Horizontal'), layout(() => [input('First name', 'Ada'), input('Last name', 'Lovelace'), input('Team', 'Analytical Engine')],
        {direction: 'horizontal', 'data-audit-layout': 'horizontal'}),
      title('Horizontal labels'), layout(() => [input('Display name', 'Ada Lovelace'), input('Contact email', 'ada.lovelace@example.com')],
        {direction: 'horizontal-labels', 'data-audit-layout': 'horizontal-labels'}),
      title('Required by default'), layout(() => [input('Account name', 'Ada'), input('Nickname', 'Enchantress of Numbers', true)],
        {defaultOptionality: 'required', 'data-audit-layout': 'required-default'}),
    ]);
  }, {play: auditLayoutReplay}),
];

export default stories;
