<script setup lang="ts">
/**
 * 官方模板：`contact-form`（Contact Form）
 * 来源：`@astryxdesign/cli@0.7.17` → `assets/templates/pages/contact-form/page.tsx`（297 行）
 *
 * Vue 差异（详见 docs/templates.md）：
 * - useState → ref；受控控件统一 `v-model:value`（等价官方 value + onChange）。
 * - 官方 `errors` 是每渲染重算的对象 → Vue `computed`。
 */
import {computed, ref} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Center} from '@syntrofic/core/Center';
import {Section} from '@syntrofic/core/Section';
import {Grid} from '@syntrofic/core/Grid';
import {Card} from '@syntrofic/core/Card';
import {Button} from '@syntrofic/core/Button';
import {Text} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {AdjustmentsIcon, RaiseHandIcon, RocketIcon} from '../shared/templateIcons';
import {TextInput} from '@syntrofic/core/TextInput';
import {Selector} from '@syntrofic/core/Selector';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Link} from '@syntrofic/core/Link';
import {Token} from '@syntrofic/core/Token';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {TextArea} from '@syntrofic/core/TextArea';
import {Divider} from '@syntrofic/core/Divider';
import {Banner} from '@syntrofic/core/Banner';

const CAMPAIGN_GOALS = [
  'Brand Awareness',
  'Product Sampling',
  'Product Launch',
  'Event Promotion',
  'Retail / In-Store',
  'Trade Show',
  'Influencer Activation',
  'Community Building',
  'Seasonal Campaign',
  'Other',
];

const LAUNCH_OPTIONS = [
  'Within 30 days',
  '1\u20133 months',
  '3\u20136 months',
  '6\u201312 months',
  '12+ months',
];

const BUDGET_OPTIONS = [
  'Under $5K/mo',
  '$5K\u2013$15K/mo',
  '$15K\u2013$50K/mo',
  '$50K\u2013$100K/mo',
  '$100K+/mo',
];

const WHY_US = [
  {
    icon: RocketIcon,
    title: 'We move fast for you',
    description: 'We cut through the noise and get straight to the work.',
  },
  {
    icon: AdjustmentsIcon,
    title: 'We build around you',
    description: "We tailor everything to what you're trying to achieve.",
  },
  {
    icon: RaiseHandIcon,
    title: 'We show up for you',
    description: 'A dedicated team that knows your brand and wants to win.',
  },
];

const fullName = ref('');
const email = ref('');
const company = ref('');
const phone = ref('');
const goals = ref<string[]>([]);
const timeline = ref('');
const budget = ref('');
const message = ref('');
const hearAboutUs = ref('');
const isDecider = ref(false);
const submitted = ref(false);

const errors = computed(() =>
  submitted.value
    ? {
        fullName: !fullName.value.trim() ? 'Required' : undefined,
        email: !email.value.trim() ? 'Required' : undefined,
        company: !company.value.trim() ? 'Required' : undefined,
        phone: !phone.value.trim() ? 'Required' : undefined,
        goals: goals.value.length === 0 ? 'Pick at least one' : undefined,
        timeline: !timeline.value ? 'Required' : undefined,
        budget: !budget.value ? 'Required' : undefined,
      }
    : {},
);

const toggleGoal = (goal: string) => {
  goals.value = goals.value.includes(goal)
    ? goals.value.filter(item => item !== goal)
    : [...goals.value, goal];
};
</script>

<template>
  <Center role="main" axis="horizontal">
    <VStack h-align="center" width="100%">
      <Section
        width="100%"
        :max-width="800"
        :padding="6"
        :padding-block="10"
        variant="section">
        <VStack :gap="6">
          <!-- Header -->
          <VStack :gap="2" h-align="center">
            <Text as="h1" type="display-1" weight="bold">
              Let's work together
            </Text>
            <Text type="body" color="secondary">
              Tell us a bit about what you're working on — we'd love to help.
            </Text>
          </VStack>

          <!-- Why work with us -->
          <VStack :gap="5">
            <Grid :columns="{minWidth: 200}" :gap="4">
              <Card v-for="item in WHY_US" :key="item.title">
                <VStack :gap="3">
                  <Icon :icon="item.icon" size="lg" color="accent" />
                  <VStack :gap="1">
                    <Text type="body" weight="bold">{{ item.title }}</Text>
                    <Text type="supporting" color="secondary">
                      {{ item.description }}
                    </Text>
                  </VStack>
                </VStack>
              </Card>
            </Grid>
          </VStack>

          <!-- Your details -->
          <VStack :gap="5">
            <Grid :columns="{minWidth: 260}" :gap="4">
              <TextInput
                v-model:value="fullName"
                label="Full Name"
                placeholder="Full Name"
                :status="
                  errors.fullName
                    ? {type: 'error', message: errors.fullName}
                    : undefined
                " />
              <TextInput
                v-model:value="email"
                label="Email"
                placeholder="you@company.com"
                :status="
                  errors.email ? {type: 'error', message: errors.email} : undefined
                " />
            </Grid>
            <Grid :columns="{minWidth: 260}" :gap="4">
              <TextInput
                v-model:value="company"
                label="Company"
                placeholder="Company"
                :status="
                  errors.company
                    ? {type: 'error', message: errors.company}
                    : undefined
                " />
              <TextInput
                v-model:value="phone"
                label="Phone"
                placeholder="Phone number"
                :status="
                  errors.phone ? {type: 'error', message: errors.phone} : undefined
                " />
            </Grid>
          </VStack>

          <Divider />

          <!-- Your project -->
          <VStack :gap="5">
            <VStack :gap="2">
              <Text type="label" color="secondary">
                What are you going for?
              </Text>
              <HStack :gap="2" wrap="wrap">
                <Token
                  v-for="goal in CAMPAIGN_GOALS"
                  :key="goal"
                  :label="goal"
                  :color="goals.includes(goal) ? 'blue' : 'default'"
                  :on-click="() => toggleGoal(goal)" />
              </HStack>
              <Banner v-if="errors.goals" status="error" :title="errors.goals" />
            </VStack>

            <Selector
              v-model:value="timeline"
              label="When are you thinking?"
              placeholder="When are you thinking of launching?"
              :options="LAUNCH_OPTIONS"
              :status="
                errors.timeline
                  ? {type: 'error', message: errors.timeline}
                  : undefined
              " />

            <Selector
              v-model:value="budget"
              label="Ballpark budget?"
              placeholder="What's your rough monthly budget?"
              :options="BUDGET_OPTIONS"
              :status="
                errors.budget
                  ? {type: 'error', message: errors.budget}
                  : undefined
              " />

            <RadioList
              v-model:value="hearAboutUs"
              label="How did you hear about us?">
              <RadioListItem label="Social media" value="social" />
              <RadioListItem label="Word of mouth" value="word-of-mouth" />
              <RadioListItem label="Search engine" value="search" />
              <RadioListItem label="Event or conference" value="event" />
              <RadioListItem label="Other" value="other" />
            </RadioList>

            <TextArea
              v-model:value="message"
              label="Anything else?"
              placeholder="Tell us whatever else is on your mind..." />

            <CheckboxInput
              v-model:value="isDecider"
              label="I'm a budget decision-maker" />
          </VStack>

          <!-- Submit -->
          <VStack :gap="3">
            <Button
              label="Submit"
              variant="primary"
              size="lg"
              @click="submitted = true" />
            <HStack :gap="1" h-align="center">
              <Text type="supporting" color="secondary">
                By submitting you agree to our
                <Link href="#" type="supporting">Privacy Policy</Link>.
              </Text>
            </HStack>
          </VStack>
        </VStack>
      </Section>
    </VStack>
  </Center>
</template>
