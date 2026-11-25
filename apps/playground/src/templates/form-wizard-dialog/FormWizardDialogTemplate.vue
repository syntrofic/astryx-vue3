<script setup lang="ts">
import {computed, reactive, ref, useId} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Center} from '@syntrofic/core/Center';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {DateInput, type ISODateString} from '@syntrofic/core/DateInput';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {Field} from '@syntrofic/core/Field';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Switch} from '@syntrofic/core/Switch';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {TimeInput, type TimeInputProps} from '@syntrofic/core/TimeInput';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {DATASETS, RECIPIENTS, SECTIONS, STEPS, TIMEZONES, WEEKDAYS} from './data';

const defaults = () => ({
  name: '', dataset: 'pipeline' as string | null, sections: ['summary', 'charts'], note: '',
  cadence: 'weekly', weekday: 'mon' as string | null, time: '08:00' as TimeInputProps['value'],
  timezone: 'pt' as string | null, startDate: undefined as ISODateString | undefined,
  recipients: ['exec'], format: 'pdf', skipEmpty: true,
});
const fields = reactive(defaults());
const step = ref(0);
const attempted = reactive(new Set<number>());
const cadenceInput = useId();
const cadenceLabel = useId();
const toast = useToast();
const datasets = [...DATASETS];
const weekdays = [...WEEKDAYS];
const zones = [...TIMEZONES];
const recipients = [...RECIPIENTS];

const errors = computed<Record<string, string>[]>(() => [
  {
    ...(fields.name.trim() ? {} : {name: 'Give the report a name.'}),
    ...(fields.sections.length ? {} : {sections: 'Include at least one section.'}),
  },
  {
    ...(fields.time ? {} : {time: 'Pick a send time.'}),
    ...(fields.startDate ? {} : {startDate: 'Pick a start date.'}),
  },
  fields.recipients.length ? {} : {recipients: 'Add at least one recipient.'},
]);
const errorCount = computed(() => attempted.has(step.value) ? Object.keys(errors.value[step.value] ?? {}).length : 0);
const isLast = computed(() => step.value === STEPS.length - 1);
const cadenceSummary = computed(() => {
  const time = fields.time ?? '—';
  if (fields.cadence === 'daily') return `Every weekday at ${time}`;
  if (fields.cadence === 'weekly') {
    const day = WEEKDAYS.find(option => option.value === fields.weekday)?.label ?? fields.weekday;
    return `${day}s at ${time}`;
  }
  return `1st of the month at ${time}`;
});
const timezoneShort = computed(() => TIMEZONES.find(zone => zone.value === fields.timezone)?.label.match(/\(([^)]+)\)/)?.[1] ?? '');
function status(key: string) {
  const message = attempted.has(step.value) ? errors.value[step.value]?.[key] : undefined;
  return message ? {type: 'error' as const, message} : undefined;
}
function reset(): void {
  step.value = 0;
  attempted.clear();
  Object.assign(fields, defaults());
}
function onOpenChange(open: boolean): void {
  if (!open) reset();
}
function next(): void {
  attempted.add(step.value);
  if (Object.keys(errors.value[step.value] ?? {}).length) return;
  if (!isLast.value) { step.value += 1; return; }
  toast({body: `${fields.name.trim()} is scheduled · ${cadenceSummary.value}`, uniqueID: 'report-scheduled'});
  reset();
}
</script>

<template>
  <Center role="region" aria-label="Report scheduler" class="dialog-wizard">
    <VisuallyHidden as="h1">Report scheduler</VisuallyHidden>
    <Dialog is-inline is-open :width="620" purpose="form" :on-open-change="onOpenChange">
      <Layout height="fill" :padding="4" default-has-dividers>
        <template #header>
          <div>
            <DialogHeader title="Schedule a report" :on-open-change="onOpenChange" :has-divider="false" />
            <LayoutHeader :has-divider="false">
              <Stepper :active-step="step" density="compact" label="Report setup progress">
                <Step v-for="(label, index) in STEPS" :key="label" :step="index" :label="label"
                  :status="attempted.has(index) && Object.keys(errors[index] ?? {}).length ? 'error' : undefined" />
              </Stepper>
            </LayoutHeader>
          </div>
        </template>
        <template #content>
          <LayoutContent>
            <FormLayout v-if="step === 0" default-optionality="optional">
              <TextInput v-model:value="fields.name" label="Report name" is-required
                placeholder="Weekly pipeline review" description="Used as the email subject line." :status="status('name')" />
              <Selector v-model:value="fields.dataset" label="Dataset" :options="datasets" />
              <CheckboxList v-model:value="fields.sections" label="Sections to include" density="compact" :status="status('sections')">
                <CheckboxListItem v-for="item in SECTIONS" :key="item.value" v-bind="item" />
              </CheckboxList>
            </FormLayout>
            <FormLayout v-else-if="step === 1" default-optionality="optional">
              <Field label="How often" :input-i-d="cadenceInput" :label-i-d="cadenceLabel" is-group-label>
                <SegmentedControl v-model:value="fields.cadence" label="How often" :aria-labelledby="cadenceLabel" layout="fill">
                  <SegmentedControlItem value="daily" label="Weekdays" />
                  <SegmentedControlItem value="weekly" label="Weekly" />
                  <SegmentedControlItem value="monthly" label="Monthly" />
                </SegmentedControl>
              </Field>
              <Selector v-if="fields.cadence === 'weekly'" v-model:value="fields.weekday" label="Day of the week" :options="weekdays" />
              <FormLayout direction="horizontal" default-optionality="optional">
                <TimeInput v-model:value="fields.time" label="Send at" is-required :status="status('time')" />
                <Selector v-model:value="fields.timezone" label="Time zone" :options="zones" />
              </FormLayout>
              <DateInput v-model:value="fields.startDate" label="First run" is-required :status="status('startDate')" />
              <Banner status="info" :title="cadenceSummary"
                description="Data is cut at the send time, so a report at 08:00 covers everything up to 08:00." />
            </FormLayout>
            <FormLayout v-else default-optionality="optional">
              <MultiSelector v-model:value="fields.recipients" label="Recipients" is-required :options="recipients"
                has-search trigger-display="badges" :status="status('recipients')"
                description="Groups resolve at send time, so new members are included automatically." />
              <RadioList v-model:value="fields.format" label="Attachment format" size="sm">
                <RadioListItem value="pdf" label="PDF" description="Best for reading. Charts render as images." />
                <RadioListItem value="csv" label="CSV" description="Raw rows, no charts or summary." />
                <RadioListItem value="both" label="Both" description="PDF in the body, CSV attached." />
              </RadioList>
              <Switch v-model:value="fields.skipEmpty" label="Skip the send when there is no new data" label-position="start" label-spacing="spread" />
              <TextArea v-model:value="fields.note" label="Note in the email" :rows="2" :max-length="200"
                placeholder="Numbers are provisional until finance closes the month." />
              <Divider />
              <MetadataList columns="single">
                <MetadataListItem label="Report">{{ fields.name.trim() || 'Untitled' }}</MetadataListItem>
                <MetadataListItem label="Runs">{{ cadenceSummary }} {{ timezoneShort }}</MetadataListItem>
                <MetadataListItem label="Sent to">
                  {{ fields.recipients.length ? `${fields.recipients.length} recipient${fields.recipients.length === 1 ? '' : 's'}` : '—' }}
                </MetadataListItem>
              </MetadataList>
            </FormLayout>
          </LayoutContent>
        </template>
        <template #footer>
          <LayoutFooter>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Back" variant="secondary" :is-disabled="step === 0" @click="step -= 1" />
              <StackItem size="fill" />
              <FieldStatus v-if="errorCount" type="error" variant="detached"
                :message="errorCount === 1 ? 'One problem above needs fixing first.' : `${errorCount} problems above need fixing first.`" />
              <Button :label="isLast ? 'Schedule report' : 'Continue'" variant="primary" @click="next" />
            </HStack>
          </LayoutFooter>
        </template>
      </Layout>
    </Dialog>
  </Center>
</template>

<style scoped>
.dialog-wizard { min-block-size: 100%; }
</style>
