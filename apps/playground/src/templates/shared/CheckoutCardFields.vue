<script setup lang="ts">
import {computed} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {errorStatus, MONTHS, YEARS, type CardDetails} from './checkoutData';
import {shellIcon} from './shellIcons';

const props = defineProps<{splitExpiry?: boolean; errors: Record<string, string>}>();
const model = defineModel<CardDetails>('value', {required: true});
const size = computed(() => props.splitExpiry ? 'lg' : 'md');
function set<K extends keyof CardDetails>(key: K, value: CardDetails[K]): void {
  model.value = {...model.value, [key]: value};
}
</script>

<template>
  <VStack :gap="3">
    <HStack v-if="splitExpiry" :gap="1.5" v-align="center" class="checkout-card__brands">
      <img src="/template-assets/visa.svg" alt="Visa" />
      <img src="/template-assets/mastercard.svg" alt="Mastercard" />
      <img src="/template-assets/amex.svg" alt="Amex" />
    </HStack>
    <TextInput :label="splitExpiry ? 'Card Number' : 'Card number'" :size="size" input-mode="numeric"
      auto-complete="off" :placeholder="splitExpiry ? '1234 5678 9012 3456' : '4242 4242 4242 4242'"
      :value="model.number" :status="errorStatus(errors.cardNumber)" @update:value="set('number', $event)">
      <template v-if="!splitExpiry" #start-icon><Icon :icon="shellIcon('LockIcon')" size="sm" /></template>
    </TextInput>
    <TextInput v-if="!splitExpiry" label="Name on card" auto-complete="off" :value="model.name"
      :status="errorStatus(errors.cardName)" @update:value="set('name', $event)" />
    <Grid v-if="splitExpiry" :columns="{minWidth: 100, max: 3}" :gap="3">
      <Selector label="Expiry Month" size="lg" placeholder="MM" :options="MONTHS" :value="model.month"
        :status="errorStatus(errors.month)" @update:value="set('month', $event)" />
      <Selector label="Expiry Year" size="lg" placeholder="YY" :options="YEARS" :value="model.year"
        :status="errorStatus(errors.year)" @update:value="set('year', $event)" />
      <TextInput label="CVC" size="lg" placeholder="123" input-mode="numeric" auto-complete="off" :value="model.cvc"
        label-tooltip="Three digits on the back of the card, or four on the front for American Express."
        :status="errorStatus(errors.cvc)" @update:value="set('cvc', $event)" />
    </Grid>
    <HStack v-else :gap="4" wrap="wrap">
      <TextInput label="Expiry" placeholder="MM/YY" :width="140" auto-complete="off" :value="model.expiry"
        :status="errorStatus(errors.expiry)" @update:value="set('expiry', $event)" />
      <TextInput label="CVC" placeholder="123" :width="140" auto-complete="off" input-mode="numeric" :value="model.cvc"
        label-tooltip="Three digits on the back of the card, or four on the front for American Express."
        :status="errorStatus(errors.cvc)" @update:value="set('cvc', $event)" />
    </HStack>
    <TextInput v-if="splitExpiry" label="Name on Card" size="lg" placeholder="John Doe" auto-complete="off"
      :value="model.name" :status="errorStatus(errors.cardName)" @update:value="set('name', $event)" />
  </VStack>
</template>

<style scoped>
.checkout-card__brands img { height: var(--spacing-5); width: auto; }
</style>
