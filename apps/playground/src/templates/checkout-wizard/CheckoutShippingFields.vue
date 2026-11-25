<script setup lang="ts">
import {computed} from 'vue';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Selector} from '@syntrofic/core/Selector';
import {TextInput} from '@syntrofic/core/TextInput';
import {COUNTRIES, POSTAL_CODE_RULES, US_STATES, errorStatus, type CheckoutAddress} from '../shared/checkoutData';

const props = defineProps<{narrow: boolean; errors: Record<string, string>}>();
const address = defineModel<CheckoutAddress>('value', {required: true});
const direction = computed(() => props.narrow ? 'vertical' : 'horizontal');
const postal = computed(() => POSTAL_CODE_RULES[address.value.country ?? 'us'] ?? POSTAL_CODE_RULES.us);

function set<K extends keyof CheckoutAddress>(key: K, value: CheckoutAddress[K]): void {
  address.value = {...address.value, [key]: value};
}
</script>

<template>
  <FormLayout default-optionality="required">
    <TextInput label="Email" type="email" placeholder="you@example.com"
      description="Order confirmation and tracking go here." :value="address.email"
      :status="errorStatus(errors.email)" @update:value="set('email', $event)" />
    <FormLayout :direction="direction" default-optionality="required">
      <TextInput label="First name" :value="address.firstName" :status="errorStatus(errors.firstName)"
        @update:value="set('firstName', $event)" />
      <TextInput label="Last name" :value="address.lastName" :status="errorStatus(errors.lastName)"
        @update:value="set('lastName', $event)" />
    </FormLayout>
    <Selector label="Country" :options="COUNTRIES" :value="address.country" @update:value="set('country', $event)" />
    <TextInput label="Street address" placeholder="123 Main Street" :value="address.address"
      :status="errorStatus(errors.address)" @update:value="set('address', $event)" />
    <TextInput label="Apartment, suite, etc." is-optional :value="address.apartment"
      @update:value="set('apartment', $event)" />
    <FormLayout :direction="direction" default-optionality="required">
      <TextInput label="City" :value="address.city" :status="errorStatus(errors.city)" @update:value="set('city', $event)" />
      <Selector v-if="address.country === 'us'" label="State" placeholder="Select state" has-search
        :options="US_STATES" :value="address.state" :status="errorStatus(errors.state)" @update:value="set('state', $event)" />
      <TextInput :label="postal?.label ?? 'Postal code'" :placeholder="postal?.placeholder"
        :value="address.postalCode" :status="errorStatus(errors.postalCode)" @update:value="set('postalCode', $event)" />
    </FormLayout>
  </FormLayout>
</template>
