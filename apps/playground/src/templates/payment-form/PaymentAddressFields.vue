<script setup lang="ts">
import {Grid} from '@syntrofic/core/Grid';
import {Selector} from '@syntrofic/core/Selector';
import {VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {ALL_US_STATES, errorStatus, type CheckoutAddress} from '../shared/checkoutData';

defineProps<{isBilling?: boolean; errors: Record<string, string>}>();
const address = defineModel<CheckoutAddress>('value', {required: true});

function set<K extends keyof CheckoutAddress>(key: K, value: CheckoutAddress[K]): void {
  address.value = {...address.value, [key]: value};
}
</script>

<template>
  <VStack :gap="3">
    <Grid v-if="!isBilling" :columns="{minWidth: 140, max: 2}" :gap="3">
      <TextInput size="lg" label="First Name" placeholder="John" :value="address.firstName" is-required
        :status="errorStatus(errors.firstName)" @update:value="set('firstName', $event)" />
      <TextInput size="lg" label="Last Name" placeholder="Doe" :value="address.lastName" is-required
        :status="errorStatus(errors.lastName)" @update:value="set('lastName', $event)" />
    </Grid>
    <TextInput size="lg" label="Address" placeholder="123 Main Street" :value="address.address" is-required
      :status="errorStatus(errors.address)" @update:value="set('address', $event)" />
    <Grid :columns="{minWidth: 140, max: 2}" :gap="3">
      <TextInput size="lg" label="City" placeholder="New York" :value="address.city" is-required
        :status="errorStatus(errors.city)" @update:value="set('city', $event)" />
      <TextInput size="lg" label="ZIP Code" placeholder="10001" :value="address.postalCode" is-required
        :status="errorStatus(errors.postalCode)" @update:value="set('postalCode', $event)" />
    </Grid>
    <Selector size="lg" label="State" placeholder="Select state" :options="ALL_US_STATES" :value="address.state"
      is-required :status="errorStatus(errors.state)" @update:value="set('state', $event)" />
    <TextInput v-if="!isBilling" size="lg" label="Phone Number" type="tel" placeholder="+1 (555) 123-4567"
      :value="address.phone" is-required :status="errorStatus(errors.phone)" @update:value="set('phone', $event)" />
  </VStack>
</template>
