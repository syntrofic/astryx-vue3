<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Button} from '@syntrofic/core/Button';
import {Center} from '@syntrofic/core/Center';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Text} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import PaymentAddressFields from './PaymentAddressFields.vue';
import CheckoutCardFields from '../shared/CheckoutCardFields.vue';
import PaymentOrderSummary from './PaymentOrderSummary.vue';
import {addressErrors, cardErrors, emptyAddress, emptyCard, errorStatus, money, paymentItems, TAX_RATE} from '../shared/checkoutData';
import {shellIcon} from '../shared/shellIcons';

const shipping = ref(emptyAddress());
const billing = ref(emptyAddress());
const card = ref(emptyCard());
const form = ref<HTMLFormElement | null>(null);
const host = ref<HTMLElement | null>(null);
const narrow = ref(false);
let observer: ResizeObserver | undefined;
function measure(width = host.value?.clientWidth ?? 0): void {
  if (width > 0) narrow.value = width <= 767;
}
function measureHost(): void { measure(); }
onMounted(() => {
  measure();
  if (host.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(([entry]) => measure(entry?.contentRect.width));
    observer.observe(host.value);
  } else window.addEventListener('resize', measureHost);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('resize', measureHost);
});
const flags = reactive({saveInfo: false, emailOffers: false, billingMatches: true, gift: false});
const notes = reactive({to: '', from: '', message: '', promo: ''});
const method = ref('standard');
const submitted = ref(false);
const quantities = reactive<Record<string, number>>({});
const removeItem = ref<(typeof paymentItems)[number] | null>(null);
const toast = useToast();
const items = computed(() => paymentItems.map(item => ({...item, qty: quantities[item.id] ?? item.qty})));
const subtotal = computed(() => items.value.reduce((sum, item) => sum + item.qty * item.price, 0));
const shippingCost = computed(() => method.value === 'expedited' ? 9.95 : 4.95);
const tax = computed(() => subtotal.value * TAX_RATE);
const total = computed(() => subtotal.value + shippingCost.value + tax.value);
const totals = computed(() => [
  {label: 'Subtotal', value: money(subtotal.value)},
  {label: 'Shipping', value: money(shippingCost.value)},
  {label: 'Tax', value: money(tax.value)},
]);
const addressProblems = computed(() => addressErrors(shipping.value, 'payment'));
const billingProblems = computed(() => flags.billingMatches ? {} : addressErrors(billing.value, 'billing'));
const cardProblems = computed(() => cardErrors(card.value, true));
const displayAddress = computed(() => submitted.value ? addressProblems.value : {});
function demo(body: string, id: string): void {
  toast({body: `Demo: ${body}`, uniqueID: id});
}
function applyPromo(): void {
  demo('the promo code would be applied here', 'apply-promo');
}
function placeOrder(): void {
  submitted.value = true;
  if ([addressProblems.value, billingProblems.value, cardProblems.value].some(errors => Object.keys(errors).length)) {
    void nextTick(() => {
      const invalid = form.value?.querySelector<HTMLElement>('[aria-invalid="true"]');
      const usable = 'input:not(:disabled), button:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
      const target = invalid?.matches(usable) ? invalid : invalid?.querySelector<HTMLElement>(usable);
      target?.focus();
    });
    return;
  }
  demo('your order would be placed here', 'place-order');
  card.value = emptyCard();
  submitted.value = false;
}
function setQuantity(id: string, value: number): void {
  quantities[id] = value;
}
function startRemoval(item: (typeof paymentItems)[number]): void {
  removeItem.value = item;
}
function saveForLater(): void {
  demo('this item would be saved for later here', 'save-for-later');
}
function confirmRemove(): void {
  if (removeItem.value) demo(`${removeItem.value.name} would be removed from your cart here`, 'remove-item');
  removeItem.value = null;
}
const policies = ['Refund policy', 'Privacy policy', 'Terms of service', 'Cancellations'];
</script>

<template>
  <Layout height="fill">
    <template #content>
      <LayoutContent role="main" :padding="0">
        <Center axis="horizontal">
          <Section variant="transparent" :max-width="1100" width="100%" :padding="6">
            <VStack :gap="5">
              <VStack :gap="2">
                <Text type="display-1" as="h1">Payment Request</Text>
                <Text type="body" color="secondary">Review your order and complete your purchase in this local demo. No payment is sent.</Text>
              </VStack>
              <Divider />
              <div ref="host" class="payment-form" :class="{'payment-form--narrow': narrow}">
                <PaymentOrderSummary v-if="narrow" :items="items" :rows="totals" :total="total"
                  @quantity="setQuantity" @remove="startRemoval" @save="saveForLater" />
                <form ref="form" novalidate @submit.prevent="placeOrder">
                  <VStack :gap="8">
                    <VStack :gap="1">
                      <HStack :gap="2" h-align="between" v-align="center">
                        <Text type="large" weight="bold" as="h2">Sign in to check out</Text>
                        <Button label="Sign In" variant="secondary" size="sm" @click="demo('sign-in would start here', 'sign-in')" />
                      </HStack>
                      <Text type="supporting" color="secondary">
                        Sign in to track your order and save your information for faster checkout.
                      </Text>
                    </VStack>
                    <VStack :gap="3">
                      <Text type="large" weight="bold" as="h2">Contact Information</Text>
                      <TextInput v-model:value="shipping.email" label="Email" size="lg" type="email"
                        placeholder="you@example.com" is-required :status="errorStatus(displayAddress.email)" />
                      <CheckboxInput label="Email me with news and offers" :value="flags.emailOffers"
                        @update:value="flags.emailOffers = $event === true" />
                    </VStack>
                    <VStack :gap="3">
                      <Text type="large" weight="bold" as="h2">Shipping Information</Text>
                      <PaymentAddressFields v-model:value="shipping" :errors="displayAddress" />
                      <CheckboxInput label="Save my information for a faster checkout" :value="flags.saveInfo"
                        @update:value="flags.saveInfo = $event === true" />
                    </VStack>
                    <VStack :gap="3">
                      <Text type="large" weight="bold" as="h2">Delivery</Text>
                      <Text type="supporting" color="secondary">Please allow 1–3 business days processing time before your order ships.</Text>
                      <RadioList v-model:value="method" label="Delivery method">
                        <RadioListItem value="standard" label="Standard (3–7 business days)">
                          <template #end-content><Text type="body" weight="medium">$4.95</Text></template>
                        </RadioListItem>
                        <RadioListItem value="expedited" label="Expedited (1–2 business days)">
                          <template #end-content><Text type="body" weight="medium">$9.95</Text></template>
                        </RadioListItem>
                      </RadioList>
                    </VStack>
                    <VStack :gap="4">
                      <VStack :gap="1">
                        <Text type="large" weight="bold" as="h2">Payment Method</Text>
                        <Text type="supporting" color="secondary">Use sample card details for this local demonstration.</Text>
                      </VStack>
                      <Grid :columns="2" :gap="3">
                        <Button label="PayPal" variant="primary" size="lg" class="payment-form__paypal"
                          @click="demo('PayPal checkout would start here', 'paypal')">
                          <img src="/template-assets/paypal.png" alt="PayPal" class="payment-form__brand" />
                        </Button>
                        <Button label="Google Pay" variant="primary" size="lg" class="payment-form__google"
                          @click="demo('Google Pay checkout would start here', 'google-pay')">
                          <img src="/template-assets/google-pay.svg" alt="Google Pay" class="payment-form__brand" />
                        </Button>
                      </Grid>
                      <HStack :gap="3" v-align="center">
                        <StackItem size="fill"><Divider /></StackItem>
                        <Text type="supporting" color="secondary">OR</Text>
                        <StackItem size="fill"><Divider /></StackItem>
                      </HStack>
                      <CheckoutCardFields v-model:value="card" split-expiry :errors="submitted ? cardProblems : {}" />
                      <CheckboxInput label="Use shipping address as billing address" :value="flags.billingMatches"
                        @update:value="flags.billingMatches = $event === true" />
                      <PaymentAddressFields v-if="!flags.billingMatches" v-model:value="billing" is-billing
                        :errors="submitted ? billingProblems : {}" />
                    </VStack>
                    <VStack :gap="3">
                      <Text type="large" weight="bold" as="h2">Promo Code</Text>
                      <HStack :gap="2" v-align="center">
                        <StackItem size="fill">
                          <TextInput v-model:value="notes.promo" size="lg" label="Promo code" is-label-hidden
                            placeholder="Enter promo code" @keydown.enter.prevent="applyPromo" />
                        </StackItem>
                        <Button label="Apply" variant="secondary" size="lg" @click="applyPromo" />
                      </HStack>
                    </VStack>
                    <VStack :gap="3">
                      <Text type="large" weight="bold" as="h2">Gift Options</Text>
                      <CheckboxInput label="Add a gift message" :value="flags.gift" @update:value="flags.gift = $event === true" />
                      <template v-if="flags.gift">
                        <Grid :columns="{minWidth: 120, max: 2}" :gap="3">
                          <TextInput v-model:value="notes.to" label="To" is-label-hidden placeholder="To" size="lg" />
                          <TextInput v-model:value="notes.from" label="From" is-label-hidden placeholder="From" size="lg" />
                        </Grid>
                        <TextArea v-model:value="notes.message" label="Gift message" is-label-hidden placeholder="Write something here" />
                      </template>
                    </VStack>
                    <VStack :gap="3">
                      <HStack :gap="3" h-align="center" wrap="wrap">
                        <Text type="supporting" color="secondary"><Icon :icon="shellIcon('ShieldIcon')" size="sm" /> Demo payment</Text>
                        <Text type="supporting" color="secondary"><Icon icon="success" size="sm" /> Free Returns</Text>
                      </HStack>
                      <Button label="Place Order" type="submit" variant="primary" size="lg" width="100%" />
                      <Button label="Continue Shopping" variant="secondary" size="lg" width="100%"
                        @click="demo('the store would open here', 'continue-shopping')" />
                      <Divider />
                      <HStack :gap="4" wrap="wrap">
                        <Link v-for="policy in policies" :key="policy" href="#" type="supporting" @click.prevent>{{ policy }}</Link>
                      </HStack>
                    </VStack>
                  </VStack>
                </form>
                <PaymentOrderSummary v-if="!narrow" class="payment-form__summary"
                  :items="items" :rows="totals" :total="total"
                  @quantity="setQuantity" @remove="startRemoval" @save="saveForLater" />
              </div>
            </VStack>
          </Section>
        </Center>
      </LayoutContent>
    </template>
  </Layout>
  <AlertDialog :is-open="removeItem !== null" :title="`Remove ${removeItem?.name ?? 'item'} from your cart?`"
    description="This demo won't change your cart." action-label="Remove"
    :on-open-change="open => { if (!open) removeItem = null; }" :on-action="confirmRemove" />
</template>

<style scoped>
.payment-form { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: var(--spacing-8); }
.payment-form form { min-inline-size: 0; }
.payment-form__summary { position: sticky; inset-block-start: var(--spacing-4); min-inline-size: 0; }
.payment-form__brand { height: var(--spacing-5); width: auto; }
.payment-form__paypal { background: #ffc439; }
.payment-form__google { background: #fff; border: 1px solid var(--color-border); }
.payment-form--narrow { grid-template-columns: minmax(0, 1fr); }
</style>
