<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, reactive, ref } from 'vue'
import { SBadge, SBanner, SButton, SCard, SCheckbox, SDisclosure, SForm, SGrid, SHeading, SIcon, SInput,
  SItem, SLink, SNumberField, SRadio, SRadioGroup, SSelect, SSeparator, SStack, SText, STextArea,
  useImperativeAlertDialog, useToast } from '../src'
import fixtures from './astryx-offerings-data.json'

const data = fixtures['payment-form']
const toast = useToast()
const { show: confirm, element: Confirm } = useImperativeAlertDialog()
const address = reactive({ firstName: '', lastName: '', address: '', city: '', zip: '', state: '', phone: '' })
const billing = reactive({ address: '', city: '', zip: '', state: '' })
const card = reactive({ number: '', month: '', year: '', cvc: '', name: '' })
const email = ref('')
const offers = ref(false)
const save = ref(false)
const same = ref(true)
const promo = ref('')
const gift = ref(false)
const giftTo = ref('')
const giftFrom = ref('')
const giftNote = ref('')
const submitted = ref(false)
const deliveryMethod = ref('standard')
const shippingMethods = [
  { id: 'standard', name: 'Standard (3–7 business days)', price: 4.95 },
  { id: 'expedited', name: 'Expedited (1–2 business days)', price: 9.95 },
]
const options = (values: string[]) => values.map(label => ({ value: label, label }))
const months = options(data.MONTHS)
const years = options(data.YEARS)
const states = options(data.US_STATES)
const items = ref(data.ORDER_ITEMS.map(line => ({ ...line, qty: line.qty as number | undefined })))
const images = data.ITEM_IMAGES as Record<string, { src: string }>
const subtotal = computed(() => items.value.reduce((sum, row) => sum + row.price * (row.qty ?? 1), 0))
const shipping = computed(() => subtotal.value >= 300 ? 0 : shippingMethods.find(item => item.id === deliveryMethod.value)?.price ?? shippingMethods[0].price)
const tax = computed(() => Math.round(subtotal.value * data.TAX / data.SUBTOTAL * 100) / 100)
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const required = (text: string | undefined) => submitted.value && !text?.trim() ? { type: 'error' as const, message: 'Required' } : undefined
const trust = [{ label: 'Secure Payment', icon: 'template:shield-check' }, { label: 'SSL Encrypted', icon: 'template:lock-closed' }, { label: 'Free Returns', icon: 'success' }]
const demo = (message: string, uniqueID?: string) => toast({ body: 'Demo: ' + message, uniqueID })
function placeOrder() {
  submitted.value = true
  const values = [email.value, ...Object.values(address), ...Object.values(card), ...(!same.value ? Object.values(billing) : [])]
  if (values.some(value => !value?.trim()) || !items.value.length) return
  demo('your order would be placed here', 'place-order')
}
function remove(id: string, name: string) {
  confirm({ title: 'Remove ' + name + ' from your cart?', confirmLabel: 'Remove',
    onConfirm: () => { items.value = items.value.filter(item => item.id !== id) } })
}
</script>

<template>
  <main class="payment-template">
    <SStack direction="vertical" :gap="24">
      <SStack direction="vertical" :gap="8">
        <SHeading :level="1">Payment Request</SHeading>
        <SText type="body" color="secondary">Review your order and complete your purchase.</SText>
      </SStack>
      <SSeparator />
      <div class="payment-grid">
        <SForm no-validate @submit="placeOrder">
          <SStack direction="vertical" :gap="32">
            <SStack direction="vertical" :gap="4">
              <SStack direction="horizontal" justify="between" align="center">
                <SHeading :level="2">Sign in to check out</SHeading><SButton label="Sign In" variant="secondary" size="sm" @click="demo('sign-in would start here', 'sign-in')" />
              </SStack>
              <SText type="supporting">Sign in to track your order and save your information for faster checkout.</SText>
            </SStack>
            <SStack direction="vertical" :gap="12">
              <SHeading :level="2">Contact</SHeading>
              <SInput v-model="email" label="Email" type="email" autocomplete="email" :status="required(email)" required />
              <SCheckbox v-model="offers" label="Email me with news and offers" />
            </SStack>
            <SStack direction="vertical" :gap="12">
              <SHeading :level="2">Shipping Address</SHeading>
              <SGrid :columns="2" :gap="12">
                <SInput v-model="address.firstName" label="First Name" autocomplete="given-name" :status="required(address.firstName)" required />
                <SInput v-model="address.lastName" label="Last Name" autocomplete="family-name" :status="required(address.lastName)" required />
              </SGrid>
              <SInput v-model="address.address" label="Address" autocomplete="shipping address-line1" :status="required(address.address)" required />
              <SGrid :min-column-width="120" :gap="12">
                <SInput v-model="address.city" label="City" autocomplete="shipping address-level2" :status="required(address.city)" required />
                <SInput v-model="address.zip" label="ZIP Code" autocomplete="shipping postal-code" :status="required(address.zip)" required />
                <SSelect v-model="address.state" label="State" :options="states" :status="required(address.state)" required />
              </SGrid>
              <SInput v-model="address.phone" label="Phone Number" type="tel" autocomplete="tel" :status="required(address.phone)" required />
              <SCheckbox v-model="save" label="Save my information for a faster checkout" />
            </SStack>
            <SRadioGroup v-model="deliveryMethod" label="Delivery method">
              <SRadio v-for="item in shippingMethods" :key="item.id" :value="item.id" :label="item.name">
                <template #end>{{ money.format(subtotal >= 300 ? 0 : item.price) }}</template>
              </SRadio>
            </SRadioGroup>
            <SStack direction="vertical" :gap="12">
              <SHeading :level="2">Payment Method</SHeading>
              <SGrid :columns="2" :gap="12">
                <SButton label="PayPal" icon="template:wallet" variant="secondary" @click="demo('PayPal would open here')" />
                <SButton label="Google Pay" icon="template:device-phone-mobile" variant="secondary" @click="demo('Google Pay would open here')" />
              </SGrid>
              <SCard :padding="16">
                <SStack direction="vertical" :gap="12">
                  <SStack direction="horizontal" align="center" justify="between" wrap>
                    <SText type="label">Credit Card</SText>
                    <SStack direction="horizontal" :gap="4"><SBadge>Visa</SBadge><SBadge>Mastercard</SBadge><SBadge>Amex</SBadge></SStack>
                  </SStack>
                  <SInput v-model="card.number" label="Card Number" inputmode="numeric" :status="required(card.number)" required />
                  <SGrid :min-column-width="115" :gap="12">
                    <SSelect v-model="card.month" label="Expiry Month" :options="months" :status="required(card.month)" required />
                    <SSelect v-model="card.year" label="Expiry Year" :options="years" :status="required(card.year)" required />
                    <SInput v-model="card.cvc" label="CVC" inputmode="numeric" :status="required(card.cvc)" required />
                  </SGrid>
                  <SInput v-model="card.name" label="Name on Card" :status="required(card.name)" required />
                  <SCheckbox v-model="same" label="Use shipping address as billing address" />
                  <template v-if="!same">
                    <SInput v-model="billing.address" label="Address" autocomplete="billing address-line1" :status="required(billing.address)" required />
                    <SGrid :min-column-width="120" :gap="12">
                      <SInput v-model="billing.city" label="City" autocomplete="billing address-level2" :status="required(billing.city)" required />
                      <SInput v-model="billing.zip" label="ZIP Code" autocomplete="billing postal-code" :status="required(billing.zip)" required />
                      <SSelect v-model="billing.state" label="State" :options="states" :status="required(billing.state)" required />
                    </SGrid>
                  </template>
                </SStack>
              </SCard>
            </SStack>
            <SStack direction="vertical" :gap="12">
              <SHeading :level="2">Promo Code</SHeading>
              <SStack direction="horizontal" align="end" :gap="8">
                <SInput v-model="promo" label="Promo code" hide-label placeholder="Enter promo code" style="flex: 1;" />
                <SButton label="Apply" variant="secondary" :disabled="!promo.trim()" @click="demo('the promo code would be applied here', 'apply-promo')" />
              </SStack>
            </SStack>
            <SStack direction="vertical" :gap="12">
              <SHeading :level="2">Gift Options</SHeading>
              <SCheckbox v-model="gift" label="Add a gift message" />
              <template v-if="gift">
                <SGrid :columns="2" :gap="12"><SInput v-model="giftTo" label="To" /><SInput v-model="giftFrom" label="From" /></SGrid>
                <STextArea v-model="giftNote" label="Gift message" :rows="3" />
              </template>
            </SStack>
            <SStack direction="vertical" :gap="12">
              <SStack direction="horizontal" :gap="16" wrap>
                <SStack v-for="item in trust" :key="item.label" direction="horizontal" :gap="4" align="center">
                  <SIcon :name="item.icon" color="secondary" size="sm" /><SText type="supporting">{{ item.label }}</SText>
                </SStack>
              </SStack>
              <SButton type="submit" label="Place Order" size="lg" />
              <SButton label="Continue Shopping" size="lg" variant="secondary" @click="demo('the store would open here', 'continue-shopping')" />
              <SSeparator />
              <SStack direction="horizontal" :gap="16" wrap>
                <SLink href="#">Terms of Service</SLink><SLink href="#">Privacy Policy</SLink><SLink href="#">Return Policy</SLink>
              </SStack>
            </SStack>
          </SStack>
        </SForm>
        <aside aria-label="Order summary" class="payment-summary">
          <SCard :padding="20">
            <SDisclosure title="Order Summary" default-open :heading-level="2">
              <SStack direction="vertical" :gap="16">
                <SStack v-for="line in items" :key="line.id" direction="vertical" :gap="8">
                  <SItem :label="line.name" :description="line.variant">
                    <template #start><img class="payment-image" :src="images[line.id].src" :alt="line.name" /></template>
                    <template #end><SText type="body" weight="bold">{{ money.format(line.price * (line.qty ?? 1)) }}</SText></template>
                  </SItem>
                  <SBadge v-if="line.limited" tone="warning">LIMITED EDITION</SBadge>
                  <SStack direction="horizontal" :gap="8" align="center" wrap>
                    <SNumberField v-model="line.qty" label="Qty" :min="1" :max="10" :step="1" style="width: 72px;" size="sm" />
                    <SButton label="Remove" variant="ghost" size="sm" @click="remove(line.id, line.name)" />
                    <SButton label="Save" variant="ghost" size="sm" @click="demo('this item would be saved for later here', 'save-for-later')" />
                  </SStack>
                  <SSeparator />
                </SStack>
                <SText v-if="!items.length" type="body" color="secondary">Your cart is empty.</SText>
                <SHeading :level="3">Order Total</SHeading>
                <dl class="payment-totals">
                  <div><dt>Subtotal</dt><dd>{{ money.format(subtotal) }}</dd></div>
                  <div><dt>Shipping</dt><dd>{{ money.format(shipping) }}</dd></div>
                  <div><dt>Tax</dt><dd>{{ money.format(tax) }}</dd></div>
                  <div><dt>Total</dt><dd>{{ money.format(subtotal + shipping + tax) }}</dd></div>
                </dl>
                <SBanner tone="info" title="Free shipping on orders over $300" />
              </SStack>
            </SDisclosure>
          </SCard>
        </aside>
      </div>
      <Confirm />
    </SStack>
  </main>
</template>

<style scoped>
.payment-template { width: min(100%, 1100px); margin: auto; padding: var(--sy-astryx-spacing-6); container: astryx-payment / inline-size; }
.payment-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(18rem, .8fr); align-items: start; gap: var(--sy-astryx-spacing-8); }
.payment-summary { position: sticky; inset-block-start: calc(var(--site-header-offset, 0px) + 16px); }
.payment-image { display: block; width: 56px; height: 56px; border-radius: var(--sy-astryx-radius-element); object-fit: cover; }
.payment-totals { display: grid; gap: 8px; margin: 0; }
.payment-totals div { display: flex; justify-content: space-between; }
.payment-totals div:last-child { font-weight: 700; border-block-start: 1px solid var(--sy-border); padding-block-start: 8px; }
.payment-totals dd { margin: 0; }
@container astryx-payment (max-width: 710px) {
  .payment-grid { grid-template-columns: minmax(0, 1fr); }
  .payment-summary { grid-row: 1; position: static; }
}
</style>
