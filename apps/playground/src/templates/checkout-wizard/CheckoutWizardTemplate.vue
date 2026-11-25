<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import CheckoutShippingFields from './CheckoutShippingFields.vue';
import CheckoutCardFields from '../shared/CheckoutCardFields.vue';
import CheckoutSummary from '../shared/CheckoutSummary.vue';
import {
  addressErrors, cardErrors, CART_ITEMS, DELIVERY_OPTIONS, emptyAddress, emptyCard, FREE_SHIPPING_THRESHOLD,
  money, PROMOS, STEPS, TAX_RATE,
} from '../shared/checkoutData';
import {shellIcon} from '../shared/shellIcons';

const host = ref<HTMLElement | null>(null);
const stage = ref<HTMLElement | null>(null);
const narrow = ref(false);
const confirmation = ref<HTMLElement | null>(null);
const cartErrorId = useId();
const cartTitleId = useId();
const usable = 'input:not(:disabled), button:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
let observer: ResizeObserver | undefined;
function measure(): void {
  const width = host.value?.clientWidth ?? 0;
  if (width > 0) narrow.value = width <= 900;
}
onMounted(() => {
  measure();
  if (host.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      if (width > 0) narrow.value = width <= 900;
    });
    observer.observe(host.value);
  } else window.addEventListener('resize', measure);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('resize', measure);
});

const step = ref(0);
const attempted = reactive(new Set<number>());
const complete = ref(false);
const quantities = reactive<Record<string, number>>({});
const promoInput = ref('');
const promoChecked = ref(false);
const appliedCode = ref<string | null>(null);
const address = ref(emptyAddress());
const card = ref(emptyCard());
const delivery = ref('standard');
const gift = ref(false);
const note = ref('');
const billingMatches = ref(true);

const items = computed(() => CART_ITEMS.map(item => ({...item, qty: quantities[item.id] ?? item.qty})).filter(item => item.qty > 0));
const count = computed(() => items.value.reduce((sum, item) => sum + item.qty, 0));
const subtotal = computed(() => items.value.reduce((sum, item) => sum + item.price * item.qty, 0));
const promo = computed(() => appliedCode.value ? PROMOS[appliedCode.value] : undefined);
const discount = computed(() => (promo.value?.rate ?? 0) * subtotal.value);
const net = computed(() => subtotal.value - discount.value);
const freeStandard = computed(() => net.value >= FREE_SHIPPING_THRESHOLD);
const deliveryOption = computed(() => DELIVERY_OPTIONS.find(option => option.value === delivery.value) ?? DELIVERY_OPTIONS[0]!);
const shipping = computed(() => freeStandard.value && delivery.value === 'standard' ? 0 : deliveryOption.value.price);
const tax = computed(() => net.value * TAX_RATE);
const total = computed(() => net.value + shipping.value + tax.value);
const totals = computed(() => [
  {label: 'Subtotal', value: money(subtotal.value)},
  ...(promo.value ? [{label: promo.value.label, value: `−${money(discount.value)}`}] : []),
  {label: `${deliveryOption.value.label} delivery`, value: shipping.value ? money(shipping.value) : 'Free'},
  {label: 'Estimated tax', value: money(tax.value)},
]);
const summaryNote = computed(() => freeStandard.value ? undefined :
  `${money(FREE_SHIPPING_THRESHOLD - net.value)} away from free standard shipping`);
const errors = computed<Record<string, string>[]>(() => [
  items.value.length ? {} : {items: 'Your cart is empty.'},
  addressErrors(address.value, 'wizard'),
  delivery.value === 'overnight' && address.value.country !== 'us'
    ? {delivery: 'Overnight delivery is only available in the US.'} : {},
  cardErrors(card.value, false),
]);
const currentErrors = computed(() => attempted.has(step.value) ? errors.value[step.value] ?? {} : {});
const issueCount = computed(() => Object.keys(currentErrors.value).length);
const promoStatus = computed(() => {
  if (promo.value) return {type: 'success' as const, message: `${promo.value.label} applied.`};
  if (promoInput.value.trim()) {
    return {type: 'warning' as const, message: promoChecked.value ? 'That promo code is not valid.' : 'Press Apply to check this code.'};
  }
  return undefined;
});
function editPromo(value: string): void {
  promoInput.value = value;
  promoChecked.value = false;
  appliedCode.value = null;
}
function applyPromo(): void {
  const code = promoInput.value.trim().toUpperCase();
  promoChecked.value = Boolean(code);
  appliedCode.value = Object.hasOwn(PROMOS, code) ? code : null;
}
function hasErrors(index: number): boolean {
  return Object.keys(errors.value[index] ?? {}).length > 0;
}
function markAndFocus(index: number): void {
  attempted.add(index);
  step.value = index;
  void nextTick(() => {
    if (index !== step.value) return;
    const root = stage.value;
    const invalid = root?.matches('[aria-invalid="true"]') ? root : root?.querySelector<HTMLElement>('[aria-invalid="true"]');
    const target = invalid?.matches(usable + ', [tabindex="-1"]') ? invalid : invalid?.querySelector<HTMLElement>(usable);
    target?.focus();
  });
}
function goTo(index: number): void {
  if (index < 0 || index >= STEPS.length) return;
  for (let candidate = step.value; candidate < index; candidate += 1) {
    attempted.add(candidate);
    if (hasErrors(candidate)) { markAndFocus(candidate); return; }
  }
  step.value = index;
}
function next(): void {
  attempted.add(step.value);
  if (hasErrors(step.value)) { markAndFocus(step.value); return; }
  if (step.value < STEPS.length - 1) { goTo(step.value + 1); return; }
  const earlier = errors.value.findIndex((_errors, index) => hasErrors(index));
  if (earlier >= 0) { markAndFocus(earlier); return; }
  complete.value = true;
  card.value = emptyCard();
  void nextTick(() => confirmation.value?.focus());
}
</script>

<template>
  <Layout height="fill" :content-width="1000" :padding="6">
    <template #content>
      <LayoutContent role="main">
        <div ref="host">
          <VStack :gap="6">
            <HStack :gap="3" v-align="center">
              <StackItem size="fill"><Heading :level="1">Checkout</Heading></StackItem>
              <HStack :gap="1.5" v-align="center">
                <Icon :icon="shellIcon('LockIcon')" size="sm" color="secondary" />
                <Text type="supporting" color="secondary">Secure checkout</Text>
              </HStack>
            </HStack>
            <div class="checkout-wizard__columns" :class="{'checkout-wizard__columns--narrow': narrow}">
              <CheckoutSummary v-if="narrow" :items="items" :rows="totals" :total="total" :note="summaryNote" collapsible />
              <VStack :gap="6" class="checkout-wizard__main">
                <VStack v-if="complete" :gap="4">
                  <Banner status="success" title="Order confirmed"
                    :description="`This local example completed an order for ${money(total)}. No payment was sent.`" />
                  <div ref="confirmation" tabindex="-1">
                    <Heading :level="2">Thanks for your order</Heading>
                  </div>
                  <Text type="body" color="secondary">The completion is stored in this page's component state so the template ends in a real, reviewable outcome.</Text>
                </VStack>
                <template v-else>
                  <Stepper :active-step="step" :on-step-click="goTo" label="Checkout progress" orientation="horizontal" density="balanced">
                    <Step v-for="(item, index) in STEPS" :key="item.label" :step="index" :label="item.label"
                      :status="attempted.has(index) && hasErrors(index) ? 'error' : undefined">
                      <template #indicator>
                        <Icon :icon="attempted.has(index) && hasErrors(index) ? 'error' : shellIcon(item.icon)" size="sm" />
                      </template>
                    </Step>
                  </Stepper>
                  <form class="checkout-wizard__form" novalidate @submit.prevent="next">
                    <div ref="stage" :aria-invalid="currentErrors.items ? true : undefined"
                      :aria-describedby="currentErrors.items ? cartErrorId : undefined"
                      :aria-labelledby="step === 0 ? cartTitleId : undefined"
                      :role="step === 0 ? 'group' : undefined" :tabindex="step === 0 ? -1 : undefined">
                      <VStack v-if="step === 0" :gap="5">
                        <Heading :id="cartTitleId" :level="2">Review your cart</Heading>
                        <VStack :gap="4">
                          <VStack v-for="item in items" :key="item.id" :gap="3">
                            <HStack :gap="4" v-align="start" wrap="wrap">
                              <Thumbnail :src="item.src" :alt="item.name" />
                              <VStack :gap="2" class="checkout-wizard__item">
                                <HStack h-align="between" :gap="2" wrap="wrap">
                                  <HStack :gap="2" v-align="center" wrap="wrap">
                                    <Text type="body" weight="medium">{{ item.name }}</Text>
                                    <Badge v-if="item.isLimited" variant="green" label="Limited" />
                                  </HStack>
                                  <Text type="body" weight="bold">{{ money(item.price * item.qty) }}</Text>
                                </HStack>
                                <Text type="supporting" color="secondary">{{ item.variant }} · {{ money(item.price) }} each</Text>
                                <HStack :gap="2" v-align="center">
                                  <NumberInput :label="`Quantity of ${item.name}`" is-label-hidden :value="item.qty"
                                    is-integer-only has-number-steppers :min="0" :max="10" :width="96"
                                    @update:value="quantities[item.id] = $event ?? item.qty" />
                                  <Button label="Remove" variant="ghost" @click="quantities[item.id] = 0" />
                                </HStack>
                              </VStack>
                            </HStack>
                            <Divider />
                          </VStack>
                        </VStack>
                        <FieldStatus v-if="currentErrors.items" :id="cartErrorId" type="error" variant="detached"
                          :message="currentErrors.items" />
                        <HStack :gap="2" v-align="end" wrap="wrap">
                          <StackItem size="fill">
                            <TextInput label="Promo code" placeholder="WELCOME10" :value="promoInput" :status="promoStatus"
                              @update:value="editPromo" @keydown.enter.prevent="applyPromo" />
                          </StackItem>
                          <Button label="Apply" variant="secondary" @click="applyPromo" />
                        </HStack>
                      </VStack>
                      <VStack v-else-if="step === 1" :gap="5">
                        <VStack :gap="1">
                          <Heading :level="2">Where should it go?</Heading>
                          <Text type="supporting" color="secondary">Delivery options and tax are calculated from this address.</Text>
                        </VStack>
                        <CheckoutShippingFields v-model:value="address" :narrow="narrow" :errors="currentErrors" />
                      </VStack>
                      <VStack v-else-if="step === 2" :gap="5">
                        <VStack :gap="1">
                          <Heading :level="2">How fast do you need it?</Heading>
                          <Text type="supporting" color="secondary">Estimates run from the day the order ships, usually 1–3 business days after you place it.</Text>
                        </VStack>
                        <FormLayout default-optionality="required">
                          <RadioList v-model:value="delivery" label="Delivery method"
                            :status="currentErrors.delivery ? {type: 'error', message: currentErrors.delivery} : undefined">
                            <RadioListItem v-for="option in DELIVERY_OPTIONS" :key="option.value" :value="option.value"
                              :label="option.label" :description="option.window">
                              <template #end-content>
                                <Text type="body" weight="medium">{{ option.value === 'standard' && freeStandard ? 'Free' : money(option.price) }}</Text>
                              </template>
                            </RadioListItem>
                          </RadioList>
                          <Divider />
                          <CheckboxInput label="This is a gift" :value="gift" @update:value="gift = $event === true" />
                          <TextArea v-model:value="note" :label="gift ? 'Gift message' : 'Delivery instructions'"
                            is-optional :rows="3" :max-length="240"
                            :placeholder="gift ? 'Happy birthday — hope these get plenty of use.' : 'Leave with the neighbour at number 14.'"
                            :description="gift ? 'Printed on a card. Prices are left off the packing slip.' : 'Passed to the carrier where they support it.'" />
                        </FormLayout>
                      </VStack>
                      <VStack v-else :gap="5">
                        <VStack :gap="1">
                          <Heading :level="2">Payment</Heading>
                          <Text type="supporting" color="secondary">This template validates payment details and completes locally. No card is charged. Use sample card details.</Text>
                        </VStack>
                        <FormLayout default-optionality="required">
                          <CheckoutCardFields v-model:value="card" :errors="currentErrors" />
                          <Divider />
                          <CheckboxInput label="Billing address matches the shipping address" :value="billingMatches"
                            @update:value="billingMatches = $event === true" />
                          <Banner v-if="!billingMatches" status="info" title="Connect a billing-address step"
                            description="This local example does not collect a separate billing address or send payment. Add that flow with your payment provider." />
                        </FormLayout>
                      </VStack>
                    </div>
                    <VStack :gap="3">
                      <FieldStatus v-if="issueCount" type="error" variant="detached"
                        :message="issueCount === 1 ? 'One problem above needs fixing first.' : `${issueCount} problems above need fixing first.`" />
                      <HStack :gap="3" v-align="center" width="100%">
                        <Button :label="step === 0 ? 'Continue shopping' : 'Back'" variant="secondary" @click="goTo(Math.max(0, step - 1))" />
                        <StackItem size="fill">
                          <Button :label="step === STEPS.length - 1 ? `Pay ${money(total)}` : 'Continue'"
                            variant="primary" type="submit" width="100%" />
                        </StackItem>
                      </HStack>
                    </VStack>
                  </form>
                </template>
              </VStack>
              <aside v-if="!narrow" class="checkout-wizard__summary" aria-label="Order summary">
                <CheckoutSummary :items="items" :item-count="count" :rows="totals" :total="total" :note="summaryNote" />
              </aside>
            </div>
          </VStack>
        </div>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.checkout-wizard__columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 360px); gap: var(--spacing-6); align-items: start; }
.checkout-wizard__columns--narrow { grid-template-columns: minmax(0, 1fr); }
.checkout-wizard__summary { position: sticky; inset-block-start: var(--spacing-6); min-inline-size: 0; }
.checkout-wizard__main, .checkout-wizard__item { min-inline-size: 0; }
.checkout-wizard__item { flex: 1; }
.checkout-wizard__form { display: grid; gap: var(--spacing-6); min-inline-size: 0; }
</style>
