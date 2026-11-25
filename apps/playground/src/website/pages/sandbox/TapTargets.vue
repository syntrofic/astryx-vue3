<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {reactive, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {DateInput, type ISODateString} from '@syntrofic/core/DateInput';
import {Divider} from '@syntrofic/core/Divider';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {TimeInput, type ISOTimeString} from '@syntrofic/core/TimeInput';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';
import TapTargetOverlay from './TapTargetOverlay.vue';
import {specimens} from './tapTargetData';

const users: SearchableItem[] = ['Alice Johnson', 'Bob Smith', 'Charlie Brown', 'Diana Prince', 'Eve Williams', 'Frank Miller']
  .map((label, index) => ({id: String(index + 1), label}));
const userSource: SearchSource = {
  search: query => users.filter(user => user.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => users.slice(0, 5),
};
const tokens = reactive({current: [users[0]!, users[2]!], recommended: [users[0]!, users[2]!]});
const show = ref(true);
const slider = ref(40);
const checked = ref(false);
const toggle = ref(false);
const radio = ref('email');
const name = ref('Ada Lovelace');
const amount = ref<number | null>(42);
const date = ref<ISODateString | undefined>('2026-01-25' as ISODateString);
const time = ref<ISOTimeString | undefined>('14:30' as ISOTimeString);
const modes = ['current', 'recommended'] as const;
</script>

<template>
  <VStack class="tap-targets" :gap="6">
    <VStack :gap="2">
      <Heading :level="1">Tap Targets — WCAG 2.5.8 AA</Heading>
      <Text type="body" color="secondary">
        AA requires a 24×24 CSS px minimum tap target, met by size or spacing. Each measured box uses the rendered control.
        The recommended overlay floors each axis to 24 independently.
      </Text>
    </VStack>
    <CheckboxInput label="Show hit-area overlay" :value="show" :on-change="value => { show = value; }" />
    <Divider />
    <VStack :gap="3">
      <Text type="label" color="secondary">NEEDS HARDENING (UPSTREAM NOTES)</Text>
      <Card v-for="item in specimens" :key="item.id">
        <VStack :gap="3">
          <HStack :gap="2" v-align="center" justify="between" wrap="wrap">
            <Text type="body" weight="semibold">{{ item.title }}</Text>
            <Badge :label="item.exempt ? 'Exempt (2.5.8)' : 'Needs hardening'"
              :variant="item.exempt ? 'neutral' : 'warning'" />
          </HStack>
          <div class="tap-targets__comparison" :class="{'tap-targets__comparison--single': item.exempt}">
            <VStack v-for="mode in item.exempt ? modes.slice(0, 1) : modes" :key="mode" :gap="2" align="center">
              <Text type="label" color="secondary">{{ mode === 'current' ? 'Measured (current)' : 'Recommended (≥24 each axis)' }}</Text>
              <TapTargetOverlay :selector="item.selector" :use-parent="item.useParent" :show="show" :recommended="mode === 'recommended'">
                <Tokenizer v-if="item.id === 'tokenizer'" label="Team members" :search-source="userSource"
                  :value="tokens[mode]" has-clear presentation="popover" :on-change="value => { tokens[mode] = value; }" />
                <TextInput v-else-if="item.id === 'text'" label="Full name" :value="name" has-clear
                  :on-change="value => { name = value; }" />
                <NumberInput v-else-if="item.id === 'number'" label="Amount" :value="amount" has-clear
                  :on-change="value => { amount = value; }" />
                <DateInput v-else-if="item.id === 'date'" label="Appointment" :value="date" has-clear
                  :on-change="value => { date = value; }" />
                <DateInput v-else-if="item.id === 'calendar'" label="Due date" :value="date"
                  :on-change="value => { date = value; }" />
                <TimeInput v-else-if="item.id === 'time'" label="Start time" :value="time" has-clear
                  :on-change="value => { time = value; }" />
                <Slider v-else-if="item.id === 'slider'" label="Volume" is-label-hidden :value="slider"
                  @update:value="value => { if (typeof value === 'number') slider = value; }" />
                <CheckboxInput v-else-if="item.id === 'checkbox'" label="Accept terms" is-label-hidden size="sm"
                  :value="checked" :on-change="value => { checked = value; }" />
                <RadioList v-else-if="item.id === 'radio'" label="Notify me via" is-label-hidden size="sm"
                  :value="radio" :on-change="value => { radio = value; }">
                  <RadioListItem label="Email" value="email" />
                  <RadioListItem label="SMS" value="sms" />
                </RadioList>
                <Switch v-else label="Dark mode" is-label-hidden size="sm" :value="toggle"
                  :on-change="value => { toggle = value; }" />
              </TapTargetOverlay>
            </VStack>
          </div>
          <Text type="supporting" color="secondary"><strong>Upstream recommendation:</strong> {{ item.recommendation }}</Text>
        </VStack>
      </Card>
    </VStack>
  </VStack>
</template>

<style scoped>
.tap-targets { max-inline-size: 980px; margin-inline: auto; padding: var(--spacing-8) var(--spacing-6); }
.tap-targets__comparison { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-6); }
.tap-targets__comparison--single { grid-template-columns: minmax(0, 1fr); }
@media (max-width: 640px) {
  .tap-targets { padding-inline: 0; }
  .tap-targets__comparison { grid-template-columns: minmax(0, 1fr); }
}
</style>
