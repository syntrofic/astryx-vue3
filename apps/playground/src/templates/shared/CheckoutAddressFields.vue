<script setup lang="ts">
import {computed} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {Selector} from '@syntrofic/core/Selector';
import {VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {ALL_US_STATES, COUNTRIES, POSTAL_CODE_RULES, US_STATES, errorStatus, type CheckoutAddress} from './checkoutData';

const props = defineProps<{mode: 'payment' | 'wizard' | 'billing'; errors: Record<string, string>}>();
const model = defineModel<CheckoutAddress>('value', {required: true});
const size = computed(() => props.mode === 'wizard' ? 'md' : 'lg');
const postal = computed(() => POSTAL_CODE_RULES[model.value.country ?? 'us'] ?? POSTAL_CODE_RULES.us);
const states = computed(() => props.mode === 'wizard' ? US_STATES : ALL_US_STATES);
function set<K extends keyof CheckoutAddress>(key: K, value: CheckoutAddress[K]): void {
  model.value = {...model.value, [key]: value};
}
</script>

<template>
  <VStack :gap="3">
    <TextInput v-if="mode === 'wizard'" label="Email" :size="size" type="email" :value="model.email"
      is-required :status="errorStatus(errors.email)" @update:value="set('email', $event)" />
    <Grid v-if="mode !== 'billing'" :columns="{minWidth: 145, max: 2}" :gap="3">
      <TextInput :label="mode === 'wizard' ? 'First name' : 'First Name'" :size="size" :value="model.firstName"
        is-required :status="errorStatus(errors.firstName)" @update:value="set('firstName', $event)" />
      <TextInput :label="mode === 'wizard' ? 'Last name' : 'Last Name'" :size="size" :value="model.lastName"
        is-required :status="errorStatus(errors.lastName)" @update:value="set('lastName', $event)" />
    </Grid>
    <Selector v-if="mode === 'wizard'" label="Country" :size="size" :options="COUNTRIES" :value="model.country"
      @update:value="set('country', $event)" />
    <TextInput :label="mode === 'wizard' ? 'Street address' : 'Address'" :size="size" :value="model.address"
      is-required :status="errorStatus(errors.address)" @update:value="set('address', $event)" />
    <TextInput v-if="mode === 'wizard'" label="Apartment, suite, etc." :size="size" :value="model.apartment"
      is-optional @update:value="set('apartment', $event)" />
    <Grid :columns="{minWidth: 125, max: 3}" :gap="3">
      <TextInput label="City" :size="size" :value="model.city" is-required
        :status="errorStatus(errors.city)" @update:value="set('city', $event)" />
      <Selector v-if="mode === 'wizard' && model.country === 'us'" label="State" :size="size" :options="states"
        :value="model.state" is-required :status="errorStatus(errors.state)" @update:value="set('state', $event)" />
      <TextInput :label="mode === 'wizard' ? postal?.label ?? 'Postal code' : 'ZIP Code'" :size="size"
        :placeholder="mode === 'wizard' ? postal?.placeholder : undefined" :value="model.postalCode"
        is-required :status="errorStatus(errors.postalCode)" @update:value="set('postalCode', $event)" />
    </Grid>
    <Selector v-if="mode !== 'wizard'" label="State" :size="size" :options="states" :value="model.state"
      is-required :status="errorStatus(errors.state)" @update:value="set('state', $event)" />
    <TextInput v-if="mode === 'payment'" label="Phone Number" :size="size" type="tel" :value="model.phone"
      is-required :status="errorStatus(errors.phone)" @update:value="set('phone', $event)" />
  </VStack>
</template>
