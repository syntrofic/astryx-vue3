<script setup lang="ts">
import {computed, reactive, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Token} from '@syntrofic/core/Token';
import GalleryPhoto from '../shared/GalleryPhoto.vue';
import {BUDGET_OPTIONS, CONTACT_COLUMNS, INQUIRY_REASONS} from './data';

const fields = reactive({fullName: '', email: '', company: '', jobTitle: '', phone: '', details: ''});
const inquiry = ref('');
const budget = ref<string | null>('');
const submitted = ref(false);
const budgets = [...BUDGET_OPTIONS];
const errors = computed(() => {
  const required = (value: string) => submitted.value && !value.trim() ? {type: 'error' as const, message: 'Required'} : undefined;
  return {fullName: required(fields.fullName), email: required(fields.email), details: required(fields.details)};
});
</script>

<template>
  <Center role="region" aria-label="Contact form" class="two-column-form">
    <Section :max-width="1100" width="100%" :padding="10" variant="transparent">
      <VStack :gap="10">
        <Grid :columns="{minWidth: 320}" align="center" :gap="10">
          <VStack :gap="6">
            <VStack :gap="3">
              <Text type="display-1" as="h1">Let's work together</Text>
              <Text type="body" color="secondary">
                Tell us what you're working on and we'll help you figure out the best path forward.
              </Text>
            </VStack>
            <GalleryPhoto :ratio="4 / 3" src="/template-assets/light-working-vertical-2.png"
              alt="Two people working at a desk" />
          </VStack>
          <Card :padding="8">
            <form novalidate @submit.prevent="submitted = true">
              <VStack :gap="4">
                <Text type="label">Your details</Text>
                <TextInput v-model:value="fields.fullName" label="Full name" is-label-hidden
                  placeholder="Full name*" :status="errors.fullName" aria-required="true" />
                <Grid :columns="{minWidth: 180}" :gap="3">
                  <TextInput v-model:value="fields.email" label="Email" is-label-hidden
                    placeholder="Email*" :status="errors.email" aria-required="true" />
                  <TextInput v-model:value="fields.company" label="Company name" is-label-hidden placeholder="Company name" />
                </Grid>
                <Grid :columns="{minWidth: 180}" :gap="3">
                  <TextInput v-model:value="fields.jobTitle" label="Job title" is-label-hidden placeholder="Job title" />
                  <TextInput v-model:value="fields.phone" label="Phone number" is-label-hidden placeholder="Phone number" />
                </Grid>
                <VStack :gap="2">
                  <Text type="label">What are you reaching out about?</Text>
                  <HStack :gap="2" wrap="wrap">
                    <Token v-for="reason in INQUIRY_REASONS" :key="reason" :label="reason"
                      :color="inquiry === reason ? 'blue' : 'default'" :aria-pressed="inquiry === reason"
                      @click="inquiry = inquiry === reason ? '' : reason" />
                  </HStack>
                </VStack>
                <Selector v-model:value="budget" label="Budget range" :options="budgets"
                  placeholder="Select a budget range..." />
                <TextArea v-model:value="fields.details" label="Project details" is-label-hidden
                  placeholder="Project details*" :status="errors.details" aria-required="true" />
                <VStack h-align="stretch">
                  <Button label="Let's connect" variant="primary" type="submit" />
                </VStack>
              </VStack>
            </form>
          </Card>
        </Grid>
        <VStack :gap="6">
          <Divider />
          <Grid :columns="{minWidth: 200, repeat: 'fit'}" :gap="6">
            <VStack v-for="contact in CONTACT_COLUMNS" :key="contact.label" :gap="1" h-align="center">
              <Text type="supporting" color="secondary">{{ contact.label }}</Text>
              <Link :href="`mailto:${contact.email}`" type="body" size="sm">{{ contact.email }}</Link>
            </VStack>
          </Grid>
        </VStack>
      </VStack>
    </Section>
  </Center>
</template>

<style scoped>
.two-column-form { min-block-size: 100%; }
</style>
