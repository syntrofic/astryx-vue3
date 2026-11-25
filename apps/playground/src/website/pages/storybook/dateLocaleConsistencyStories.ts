// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Calendar, type ISODateString} from '@syntrofic/core/Calendar';
import {DateInput} from '@syntrofic/core/DateInput';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import type {Fixture} from './storyCatalog';

const LocaleDateExamples = defineComponent({
  props: {locale: {type: String, required: true}},
  setup(props) {
    const value = ref<ISODateString | undefined>('2026-08-22');
    function change(next: ISODateString | undefined) {
      value.value = next;
    }
    return () => h(InternationalizationProvider, {locale: props.locale}, {
      default: () => h('section', {
        'aria-label': `${props.locale} date examples`,
        style: {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', minWidth: 0},
      }, [
        h(Heading, {level: 2}, {default: () => props.locale}),
        h(DateInput, {label: 'Selected date', value: value.value, onChange: change, format: 'date_long', nativePicker: 'never'}),
        h(Text, {}, {default: () => [
          'Timestamp: ', h(Timestamp, {value: '2026-08-22T12:00:00Z', format: 'date_long'}),
        ]}),
        h(Calendar, {
          mode: 'single', value: value.value ?? null, onChange: change, focusDate: '2026-08-01',
        }),
      ]),
    });
  },
});

const fixtures: readonly Fixture[] = [{
  name: 'FrenchAndThaiGregorian',
  view: defineComponent({
    setup: () => () => h('div', {
      style: {display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--spacing-8)'},
    }, [h(LocaleDateExamples, {locale: 'fr-FR'}), h(LocaleDateExamples, {locale: 'th-TH'})]),
  }),
}];

export default fixtures;
