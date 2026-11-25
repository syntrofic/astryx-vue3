<script setup lang="ts">
import {ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';

const email = ref('');
const shipping = ref('economy');
const payment = ref('card');
const number = ref('');
const expiry = ref('');
const cvc = ref('');
const country = ref('United States');
const save = ref(true);
const preview = ref(false);
const shippingOptions = [
  {value: 'economy', label: 'Economy Shipping', description: 'Delivered in 5–7 business days', price: '$12.00'},
  {value: 'standard', label: 'Standard Shipping', description: 'Delivered in 3–5 business days', price: '$16.00'},
  {value: 'express', label: 'Express Shipping', description: 'Delivered in 1–2 business days', price: '$24.00'},
];
function showPaymentPreview() {
  number.value = '';
  expiry.value = '';
  cvc.value = '';
  preview.value = true;
}
</script>

<template>
  <Card height="100%" :padding="5">
    <VStack :gap="4">
      <Heading :level="2">Checkout</Heading>
      <TextInput v-model:value="email" label="Email" placeholder="you@studio.com" size="lg" />
      <RadioList v-model:value="shipping" label="Shipping method" description="Delivery time may vary based on location and availability.">
        <RadioListItem v-for="method in shippingOptions" :key="method.value" :value="method.value" :label="method.label" :description="method.description">
          <template #end-content><Text type="body" weight="bold">{{ method.price }}</Text></template>
        </RadioListItem>
      </RadioList>
      <VStack :gap="2">
        <Text type="supporting" weight="bold">Payment method</Text>
        <SegmentedControl v-model:value="payment" layout="fill" label="Payment method">
          <SegmentedControlItem value="card" label="Card" />
          <SegmentedControlItem value="apple" label="Apple Pay" />
          <SegmentedControlItem value="google" label="Google Pay" />
        </SegmentedControl>
      </VStack>
      <TextInput v-model:value="number" label="Card number" placeholder="1234 1234 1234 1234" size="lg" />
      <div class="showcase-payment__split">
        <TextInput v-model:value="expiry" label="Expiry" placeholder="MM / YY" size="lg" />
        <TextInput v-model:value="cvc" label="CVC" placeholder="123" size="lg" />
      </div>
      <Selector v-model:value="country" label="Country" size="lg" :options="['United States', 'Canada', 'United Kingdom', 'Germany', 'Japan', 'Australia']" />
      <CheckboxInput :value="save" label="Securely save my information for 1-click checkout"
        description="Pay faster on Studio and everywhere Link is accepted." @update:value="save = $event === true" />
      <Banner v-if="preview" status="info" title="Payment preview only" description="No payment is submitted or saved." />
      <Button label="Pay now" variant="primary" size="lg" @click="showPaymentPreview" />
    </VStack>
  </Card>
</template>

<style scoped>
.showcase-payment__split { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: var(--spacing-2); }
</style>
