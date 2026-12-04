<script setup lang="ts">
import {ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Icon} from '@syntrofic/core/Icon';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {shellIcon} from '../../../templates/shared/shellIcons';

const isNarrow = ref(false);
if (typeof window !== 'undefined') {
  const query = window.matchMedia('(max-width: 899px)');
  const sync = () => { isNarrow.value = query.matches; };
  sync();
  query.addEventListener('change', sync);
}

const email = ref('');
const shipping = ref('economy');
const payment = ref('card');
const cardNumber = ref('');
const expiry = ref('');
const cvc = ref('');
const country = ref<string | undefined>('us');
const saveInformation = ref(true);
const showPaymentPreview = ref(false);
const shippingOptions = [
  {value: 'economy', label: 'Economy Shipping', description: 'Delivered in 5–7 business days', price: '$12.00'},
  {value: 'standard', label: 'Standard Shipping', description: 'Delivered in 3–5 business days', price: '$16.00'},
  {value: 'express', label: 'Express Shipping', description: 'Delivered in 1–2 business days', price: '$24.00'},
];
const countryOptions = [
  {value: 'us', label: 'United States'}, {value: 'ca', label: 'Canada'},
  {value: 'uk', label: 'United Kingdom'}, {value: 'de', label: 'Germany'},
  {value: 'jp', label: 'Japan'}, {value: 'au', label: 'Australia'},
];
const methods = [
  {value: 'card', label: 'Card', aria: 'Pay with card', icon: shellIcon('CreditCardIcon')},
  {value: 'apple', label: 'Apple Pay', aria: 'Pay with Apple Pay', icon: shellIcon('MobileIcon')},
  {value: 'google', label: 'Google Pay', aria: 'Pay with Google Pay', icon: shellIcon('WalletIcon')},
];
</script>

<template>
  <Card height="100%" :padding="isNarrow ? 4 : 5" class="showcase-checkout">
    <VStack :gap="4">
      <Heading :level="2">Checkout</Heading>
      <VStack :gap="3">
        <TextInput v-model:value="email" label="Email" placeholder="you@studio.com" size="lg" />
        <RadioList v-model:value="shipping" label="Shipping method" description="Delivery time may vary based on location and availability.">
          <RadioListItem v-for="method in shippingOptions" :key="method.value" :value="method.value" :label="method.label" :description="method.description">
            <template #end-content><Text type="body" weight="bold">{{ method.price }}</Text></template>
          </RadioListItem>
        </RadioList>
        <VStack :gap="2">
          <Text type="supporting" weight="bold">Payment method</Text>
          <div class="showcase-checkout__methods">
            <SelectableCard v-for="method in methods" :key="method.value" :label="method.aria"
              :is-selected="payment === method.value" :padding="3" @change="payment = method.value">
              <VStack :gap="1" h-align="center">
                <Icon :icon="method.icon" size="md" />
                <Text type="supporting" weight="bold" justify="center">{{ method.label }}</Text>
              </VStack>
            </SelectableCard>
          </div>
        </VStack>
        <TextInput v-model:value="cardNumber" label="Card number" placeholder="1234 1234 1234 1234" size="lg" />
        <div class="showcase-checkout__split">
          <TextInput v-model:value="expiry" label="Expiry" placeholder="MM / YY" size="lg" />
          <TextInput v-model:value="cvc" label="CVC" placeholder="123" size="lg" />
        </div>
        <Selector v-model:value="country" label="Country" size="lg" :options="countryOptions" />
      </VStack>
      <CheckboxInput v-model:value="saveInformation" label="Securely save my information for 1-click checkout"
        description="Pay faster on Studio and everywhere Link is accepted." />
      <Banner v-if="showPaymentPreview" status="info" title="Payment preview only" description="No payment is submitted or saved." />
      <Button label="Pay now" variant="primary" size="lg" @click="showPaymentPreview = true">
        <template #icon><Icon :icon="shellIcon('LockIcon')" size="sm" /></template>
      </Button>
    </VStack>
  </Card>
</template>

<style scoped>
.showcase-checkout__methods,
.showcase-checkout__split { display: grid; gap: var(--spacing-2); }
.showcase-checkout__methods { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.showcase-checkout__split { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 720px) {
  .showcase-checkout__methods,
  .showcase-checkout__split { grid-template-columns: minmax(0, 1fr); }
}
</style>
