<script setup lang="ts">
import {computed, nextTick, reactive, ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {Divider} from '@syntrofic/core/Divider';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Grid} from '@syntrofic/core/Grid';
import {InputGroup, InputGroupText} from '@syntrofic/core/InputGroup';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {ADDONS, PLANS, REGIONS, ROLE_LABELS, STEPS, TAKEN_SLUGS} from './data';

const step = ref(0);
const attempted = reactive(new Set<number>());
const form = ref<HTMLElement | null>(null);
const fields = reactive({
  name: 'Northwind Robotics', slug: 'northwind-robotics', region: 'us-east' as string | null, visibility: 'invite',
  invites: 'amara.diallo@northwind.dev\nfelix.tran@northwind.dev\nrosa.marchetti@northwind.dev',
  role: 'member', sendNow: true, inviteNote: '', planId: 'growth', seats: 8 as number | null,
  addons: ['audit'], digest: true, acceptedTerms: false,
});
const toast = useToast();
const emails = computed(() => fields.invites.split(/[\n,]/).map(email => email.trim()).filter(Boolean));
const plan = computed(() => PLANS.find(option => option.id === fields.planId) ?? PLANS[0]!);
const extras = computed(() => ADDONS.filter(option => fields.addons.includes(option.id)));
const pricePerSeat = computed(() => plan.value.pricePerSeat + extras.value.reduce((sum, option) => sum + option.price, 0));
const total = computed(() => pricePerSeat.value * (fields.seats ?? 0));
const money = (amount: number) => `$${amount.toLocaleString()}`;
const errors = computed(() => {
  const workspace: Record<string, string> = {};
  const team: Record<string, string> = {};
  const planStep: Record<string, string> = {};
  const review: Record<string, string> = {};
  if (!fields.name.trim()) workspace.name = 'Enter a name for the workspace.';
  if (!fields.slug.trim()) workspace.slug = 'Enter a URL for the workspace.';
  else if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(fields.slug)) workspace.slug = 'Use lowercase letters, numbers, and hyphens, starting and ending with a letter or number.';
  else if (TAKEN_SLUGS.includes(fields.slug)) workspace.slug = `terrace.app/${fields.slug} is already taken.`;
  const invalid = emails.value.filter(email => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
  if (invalid.length) team.invites = `Not a valid email address: ${invalid.join(', ')}`;
  const seats = fields.seats ?? 0;
  if (seats < 1) planStep.seats = 'A workspace needs at least one seat.';
  else if (seats > plan.value.seatLimit) planStep.seats = `${plan.value.label} tops out at ${plan.value.seatLimit} seats. Choose a larger plan or reduce the seat count.`;
  else if (seats < emails.value.length + 1) planStep.seats = `You are inviting ${emails.value.length} ${emails.value.length === 1 ? 'person' : 'people'} plus yourself, so you need at least ${emails.value.length + 1} seats.`;
  if (!fields.acceptedTerms) review.terms = 'Accept the terms to create the workspace.';
  return [workspace, team, planStep, review];
});
const outstanding = computed(() => STEPS.flatMap((stage, index) =>
  index !== step.value && attempted.has(index) && Object.keys(errors.value[index] ?? {}).length ? [{...stage, index}] : []));
function status(key: string) {
  const message = attempted.has(step.value) ? errors.value[step.value]?.[key] : undefined;
  return message ? {type: 'error' as const, message} : undefined;
}
function goTo(index: number): void {
  if (index < 0 || index >= STEPS.length) return;
  if (index > step.value) attempted.add(step.value);
  step.value = index;
}
function focusError(key: string): void {
  void nextTick(() => form.value?.querySelector<HTMLElement>(`[data-field="${key}"] :is(input,textarea)`)?.focus());
}
function next(): void {
  attempted.add(step.value);
  const first = Object.keys(errors.value[step.value] ?? {})[0];
  if (first) { focusError(first); return; }
  if (step.value < STEPS.length - 1) { goTo(step.value + 1); return; }
  const index = errors.value.findIndex(entry => Object.keys(entry).length);
  if (index >= 0) {
    attempted.add(index);
    goTo(index);
    const key = Object.keys(errors.value[index] ?? {})[0];
    if (key) focusError(key);
  } else toast({body: 'Demo: your workspace would be created here', uniqueID: 'create-workspace'});
}
function skip(): void {
  fields.invites = '';
  fields.inviteNote = '';
  goTo(2);
}
const headings = ['Workspace details', 'Invite your team', 'Choose a plan', 'Review and create'];
const visibilities: Record<string, string> = {invite: 'Invite only', domain: 'Same domain', anyone: 'Anyone'};
</script>

<template>
  <Layout height="fill" :content-width="720" :padding="5">
    <template #header>
      <LayoutHeader>
        <HStack h-align="between" v-align="center" :gap="3">
          <Heading :level="1">Create workspace</Heading>
          <Button label="Cancel" variant="ghost" @click="toast({body: 'Demo: workspace creation would be cancelled here', uniqueID: 'cancel-workspace'})" />
        </HStack>
        <Stepper :active-step="step" :on-step-click="goTo" label="Create workspace progress">
          <Step v-for="(stage, index) in STEPS" :key="stage.label" :step="index" v-bind="stage"
            :status="attempted.has(index) && Object.keys(errors[index] ?? {}).length ? 'error' : undefined" />
        </Stepper>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent>
        <div ref="form">
          <VStack :gap="5">
            <Heading :level="2">{{ headings[step] }}</Heading>
            <FormLayout v-if="step === 0" default-optionality="optional">
              <div data-field="name"><TextInput v-model:value="fields.name" label="Workspace name" is-required :status="status('name')" /></div>
              <div data-field="slug">
                <InputGroup label="Workspace URL" is-required :status="status('slug')">
                  <InputGroupText>terrace.app/</InputGroupText>
                  <TextInput v-model:value="fields.slug" label="Workspace URL" is-label-hidden />
                </InputGroup>
              </div>
              <Selector v-model:value="fields.region" label="Data region" :options="REGIONS" />
              <RadioList v-model:value="fields.visibility" label="Who can join">
                <RadioListItem v-for="(label, value) in visibilities" :key="value" :value="value" :label="label" />
              </RadioList>
            </FormLayout>
            <FormLayout v-else-if="step === 1" default-optionality="optional">
              <div data-field="invites"><TextArea v-model:value="fields.invites" label="Email addresses" :rows="4" :status="status('invites')" /></div>
              <RadioList v-model:value="fields.role" label="Default role for invitees">
                <RadioListItem v-for="(label, value) in ROLE_LABELS" :key="value" :value="value" :label="label" />
              </RadioList>
              <Switch v-model:value="fields.sendNow" label="Send invites as soon as the workspace is created" label-position="start" label-spacing="spread" />
              <TextArea v-if="fields.sendNow" v-model:value="fields.inviteNote" label="Add a note to the invite" :rows="2" />
            </FormLayout>
            <FormLayout v-else-if="step === 2" default-optionality="optional">
              <Text type="label">Plan</Text>
              <Grid :columns="{minWidth: 160, max: 3}" :gap="3">
                <SelectableCard v-for="option in PLANS" :key="option.id" :label="`${option.label} plan`"
                  :is-selected="fields.planId === option.id" :padding="4" @update:is-selected="fields.planId = option.id">
                  <VStack :gap="2">
                    <Text type="label">{{ option.label }}</Text>
                    <Badge v-if="option.id === 'growth'" variant="success" label="Recommended" />
                    <Text type="large" weight="bold">{{ option.pricePerSeat === 0 ? 'Free' : `${money(option.pricePerSeat)}/seat` }}</Text>
                    <Text type="supporting" color="secondary">{{ option.description }}</Text>
                  </VStack>
                </SelectableCard>
              </Grid>
              <div data-field="seats"><NumberInput v-model:value="fields.seats" label="Seats" :status="status('seats')" /></div>
              <CheckboxList v-model:value="fields.addons" label="Add-ons">
                <CheckboxListItem v-for="addon in ADDONS" :key="addon.id" :value="addon.id"
                  :label="`${addon.label} — ${money(addon.price)}/seat`" :description="addon.description" />
              </CheckboxList>
              <Divider />
              <Switch v-model:value="fields.digest" label="Weekly usage digest"
                description="Email admins a summary of seats and activity every Monday." label-position="start" label-spacing="spread" />
              <Card variant="muted" :padding="5">
                <HStack :gap="3" v-align="center" h-align="between">
                  <VStack :gap="0.5">
                    <Text type="label">Estimated monthly cost</Text>
                    <Text type="supporting" color="secondary">{{ fields.seats }} seats × {{ money(pricePerSeat) }}</Text>
                  </VStack>
                  <Text type="display-3">{{ money(total) }}</Text>
                </HStack>
              </Card>
            </FormLayout>
            <VStack v-else :gap="4">
              <Banner v-if="outstanding.length" status="warning" title="Some steps still need attention">
                <template #end-content>
                  <Button v-if="outstanding[0]" :label="`Go to ${outstanding[0].label}`" variant="secondary" @click="goTo(outstanding[0].index)" />
                </template>
              </Banner>
              <MetadataList columns="single">
                <MetadataListItem label="Workspace name">{{ fields.name }}</MetadataListItem>
                <MetadataListItem label="Workspace URL">terrace.app/{{ fields.slug }}</MetadataListItem>
                <MetadataListItem label="Data region">{{ REGIONS.find(region => region.value === fields.region)?.label }}</MetadataListItem>
                <MetadataListItem label="Who can join">{{ visibilities[fields.visibility] }}</MetadataListItem>
                <MetadataListItem label="Invitations">{{ emails.length }} · {{ ROLE_LABELS[fields.role] }}</MetadataListItem>
                <MetadataListItem label="Plan">{{ plan.label }} · {{ fields.seats }} seats</MetadataListItem>
                <MetadataListItem label="Add-ons">{{ extras.map(item => item.label).join(', ') || 'None' }}</MetadataListItem>
                <MetadataListItem label="Estimated monthly cost">{{ money(total) }}</MetadataListItem>
              </MetadataList>
              <div data-field="terms">
                <CheckboxInput :value="fields.acceptedTerms" :status="status('terms')"
                  label="I agree to the Terms of Service and the Data Processing Addendum" @update:value="fields.acceptedTerms = $event === true" />
              </div>
            </VStack>
          </VStack>
        </div>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter>
        <HStack :gap="3" v-align="center">
          <Button v-if="step === 1" label="Skip" variant="ghost" @click="skip" />
          <StackItem size="fill" />
          <Button label="Back" variant="secondary" :is-disabled="step === 0" @click="goTo(step - 1)" />
          <Button :label="step === 3 ? 'Create workspace' : 'Next'" variant="primary" @click="next" />
        </HStack>
      </LayoutFooter>
    </template>
  </Layout>
</template>
