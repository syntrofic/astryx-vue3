<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, reactive, ref } from 'vue'
import { SAspectRatio, SBanner, SButton, SCard, SCenter, SCheckbox, SForm, SGrid, SIcon, SInput, SLink,
  SRadio, SRadioGroup, SSelect, SSeparator, SStack, SText, STextArea, SToggleButton } from '../src'

const props = defineProps<{ kind: string }>()
const split = computed(() => props.kind === 'form-two-column')
const values = reactive({ name: '', email: '', company: '', job: '', phone: '', details: '' })
const goals = ref<string[]>([])
const timeline = ref<string>()
const budget = ref<string>()
const heard = ref<string>()
const decision = ref(false)
const submitted = ref(false)
const inquiry = ref('')
const contacts = [
  ['General inquiries', 'hello@company.com'], ['New business', 'newbiz@company.com'], ['Press & partnerships', 'press@company.com'],
]
const reasons = ['New business', 'General inquiry', 'Press & media', 'Partnerships', 'Product feedback', 'Technical support', 'Other']
const goalsAvailable = ['Brand Awareness', 'Product Sampling', 'Product Launch', 'Event Promotion', 'Retail / In-Store', 'Trade Show',
  'Influencer Activation', 'Community Building', 'Seasonal Campaign', 'Other']
const timelines = ['Within 30 days', '1–3 months', '3–6 months', '6–12 months', '12+ months'].map(label => ({ value: label, label }))
const budgets = computed(() => (split.value ? ['Under $10k', '$10k – $50k', '$50k – $100k', '$100k – $500k', '$500k+', 'Not sure yet']
  : ['Under $5K/mo', '$5K–$15K/mo', '$15K–$50K/mo', '$50K–$100K/mo', '$100K+/mo']).map(label => ({ value: label, label })))
const discovery = [{ value: 'social', label: 'Social media' }, { value: 'word-of-mouth', label: 'Word of mouth' }, { value: 'search', label: 'Search engine' },
  { value: 'event', label: 'Event or conference' }, { value: 'other', label: 'Other' }]
const highlights = [
  { icon: 'template:rocket-launch', title: 'We move fast for you', description: 'We cut through the noise and get straight to the work.' },
  { icon: 'template:adjustments-horizontal', title: 'We build around you', description: "We tailor everything to what you're trying to achieve." },
  { icon: 'template:hand-raised', title: 'We show up for you', description: 'A dedicated team that knows your brand and wants to win.' },
]
const status = (value?: string) => submitted.value && !value?.trim() ? { type: 'error' as const, message: 'Required' } : undefined
const title = "Let's work together"
function toggleGoal(goal: string, selected: boolean) {
  goals.value = selected ? [...goals.value, goal] : goals.value.filter(item => item !== goal)
}
</script>

<template>
  <SCenter role="main" axis="horizontal" :padding="24">
    <SStack direction="vertical" :gap="40" width="100%" :max-width="split ? 1100 : 800">
      <SStack v-if="!split" direction="vertical" align="center" :gap="8">
        <SText type="display-1" as="h1" weight="bold" align="center">{{ title }}</SText>
        <SText type="body" color="secondary" align="center">Tell us a bit about what you're working on — we'd love to help.</SText>
      </SStack>
      <SGrid v-if="!split" :min-column-width="200" :gap="16">
        <SCard v-for="benefit in highlights" :key="benefit.title" :padding="16">
          <SStack direction="vertical" :gap="8">
            <SIcon :name="benefit.icon" />
            <SText type="body" weight="bold">{{ benefit.title }}</SText>
            <SText type="supporting">{{ benefit.description }}</SText>
          </SStack>
        </SCard>
      </SGrid>
      <div class="contact-template" :class="{ 'contact-template--split': split }">
        <SStack v-if="split" direction="vertical" :gap="24">
          <SStack direction="vertical" :gap="12">
            <SText type="display-1" as="h1">{{ title }}</SText>
            <SText type="body" color="secondary">Tell us what you're working on and we'll help you figure out the best path forward.</SText>
          </SStack>
          <SAspectRatio :ratio="4 / 3" class="contact-cover">
            <img src="/astryx-assets/light-working-vertical-2.png" alt="Two people working at a desk" />
          </SAspectRatio>
        </SStack>
        <component :is="split ? SCard : 'div'" :padding="split ? 32 : undefined">
          <SForm no-validate @submit="submitted = true">
            <SStack direction="vertical" :gap="16">
              <SText v-if="split" type="label">Your details</SText>
              <SInput v-if="split" v-model="values.name" label="Full name" placeholder="Full name*" hide-label required :status="status(values.name)" />
              <SGrid :min-column-width="split ? 130 : 220" :gap="8">
                <SInput v-if="!split" v-model="values.name" label="Full Name" placeholder="Full Name" required :status="status(values.name)" />
                <SInput v-model="values.email" label="Email" :placeholder="split ? 'Email*' : 'you@company.com'" type="email"
                  :hide-label="split" required :status="status(values.email)" />
                <SInput v-model="values.company" :label="split ? 'Company name' : 'Company'" :placeholder="split ? 'Company name' : 'Company'"
                  :hide-label="split" :required="!split" :status="split ? undefined : status(values.company)" />
                <SInput v-if="split" v-model="values.job" label="Job title" placeholder="Job title" hide-label />
                <SInput v-model="values.phone" :label="split ? 'Phone number' : 'Phone'" placeholder="Phone number" type="tel"
                  :hide-label="split" :required="!split" :status="split ? undefined : status(values.phone)" />
              </SGrid>
              <SStack direction="vertical" :gap="8">
                <SText type="label" :color="split ? undefined : 'secondary'">{{ split ? 'What are you reaching out about?' : 'Campaign goals' }}</SText>
                <SStack direction="horizontal" :gap="4" wrap role="group" :aria-label="split ? 'Inquiry reason' : 'Campaign goals'">
                  <SToggleButton v-for="option in split ? reasons : goalsAvailable" :key="option" :label="option"
                    :model-value="split ? inquiry === option : goals.includes(option)"
                    @update:model-value="split ? (inquiry = $event ? option : '') : toggleGoal(option, Boolean($event))" />
                </SStack>
                <SBanner v-if="submitted && !split && !goals.length" tone="danger" title="Pick at least one" />
              </SStack>
              <SSelect v-if="!split" v-model="timeline" label="When are you thinking?" placeholder="When are you thinking of launching?"
                :options="timelines" required :status="status(timeline)" />
              <SSelect v-model="budget" :label="split ? 'Budget range' : 'Ballpark budget?'" :required="!split" :hide-label="split"
                :placeholder="split ? 'Select a budget range...' : &quot;What's your rough monthly budget?&quot;" :options="budgets"
                :status="split ? undefined : status(budget)" />
              <SRadioGroup v-if="!split" v-model="heard" label="How did you hear about us?">
                <SRadio v-for="option in discovery" :key="option.value" v-bind="option" />
              </SRadioGroup>
              <STextArea v-model="values.details" :label="split ? 'Project details' : 'Anything else?'"
                :placeholder="split ? 'Project details*' : 'Tell us whatever else is on your mind...'" :required="split"
                :status="split ? status(values.details) : undefined" :rows="4" />
              <SCheckbox v-if="!split" v-model="decision" label="I'm a budget decision-maker" />
              <SButton type="submit" :label="split ? &quot;Let's connect&quot; : 'Submit'" :size="split ? 'md' : 'lg'" />
              <SText v-if="!split" type="supporting" align="center">By submitting you agree to our <SLink href="#">Privacy Policy</SLink>.</SText>
            </SStack>
          </SForm>
        </component>
      </div>
      <SStack v-if="split" direction="vertical" :gap="24">
        <SSeparator />
        <SGrid :min-column-width="200" :gap="24">
          <SStack v-for="[label, address] in contacts" :key="label" direction="vertical" :gap="4" align="center">
            <SText type="supporting">{{ label }}</SText><SLink :href="'mailto:' + address">{{ address }}</SLink>
          </SStack>
        </SGrid>
      </SStack>
    </SStack>
  </SCenter>
</template>

<style scoped>
.contact-template--split { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); align-items: center; gap: 40px; }
.contact-cover { border-radius: var(--sy-astryx-radius-container); }
.contact-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
