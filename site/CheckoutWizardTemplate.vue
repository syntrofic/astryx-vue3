<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, useTemplateRef } from 'vue'
import { SBadge, SBanner, SButton, SCard, SCheckbox, SFieldStatus, SFormWizard, SImage, SInput, SMetadataList, SNumberStepper, SRadio, SRadioGroup, SText, STextArea } from '../src'
import type { WizardStep } from '../src'

const steps: WizardStep[] = [
  { id: 'cart', title: 'Cart', description: 'Review your items and quantities.', icon: 'cart' },
  { id: 'shipping', title: 'Shipping', description: 'Enter the address for delivery and tax.', icon: 'location' },
  { id: 'delivery', title: 'Delivery', description: 'Choose a delivery speed and options.', icon: 'shipping' },
  { id: 'payment', title: 'Payment', description: 'Enter demo payment details.', icon: 'credit-card' },
]
const products = [
  { id: 'mug', name: 'Speckled Stoneware Mug', variant: 'Hand-thrown · 12 oz', price: 78, initial: 2, image: '/astryx-assets/light-product-1.png', limited: false },
  { id: 'plate', name: 'Stoneware Dinner Plate', variant: 'Reactive glaze · 10 in', price: 72, initial: 1, image: '/astryx-assets/light-product-4.png', limited: false },
  { id: 'bowl', name: 'Cereal Bowl', variant: 'Speckled clay · 6 in', price: 80, initial: 1, image: '/astryx-assets/light-product-5.png', limited: true },
]
const deliveryOptions = [
  { value: 'standard', label: 'Standard', window: '3–7 business days', price: 4.95 },
  { value: 'expedited', label: 'Expedited', window: '1–2 business days', price: 9.95 },
  { value: 'overnight', label: 'Overnight', window: 'Next business day by 5pm', price: 24.95 },
]
const countries = [{ value: 'us', label: 'United States' }, { value: 'ca', label: 'Canada' }, { value: 'uk', label: 'United Kingdom' }]
const states = ['California', 'Illinois', 'Massachusetts', 'New York', 'Oregon', 'Texas', 'Washington'].map(value => ({ value, label: value }))
const postcodes: Record<string, { label: string; placeholder: string; pattern: RegExp; error: string }> = {
  us: { label: 'ZIP code', placeholder: '10001', pattern: /^\d{5}(?:-\d{4})?$/, error: 'Enter a 5-digit ZIP code, with an optional 4-digit suffix.' },
  ca: { label: 'Postal code', placeholder: 'K1A 0B1', pattern: /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i, error: 'Enter a Canadian postal code, for example K1A 0B1.' },
  uk: { label: 'Postcode', placeholder: 'SW1A 1AA', pattern: /^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i, error: 'Enter a UK postcode, for example SW1A 1AA.' },
}
const promos: Record<string, { label: string; rate: number }> = {
  WELCOME10: { label: 'WELCOME10 · 10% off', rate: .1 }, CLAY20: { label: 'CLAY20 · 20% off', rate: .2 },
}
const host = useTemplateRef<HTMLElement>('host')
const width = ref(0)
let observer: ResizeObserver | undefined
const narrow = computed(() => width.value > 0 && width.value <= 900)
onMounted(() => {
  if (!host.value || typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(entries => { width.value = entries[0]?.contentRect.width ?? host.value?.clientWidth ?? 0 })
  observer.observe(host.value)
  width.value = host.value.clientWidth
})
onScopeDispose(() => observer?.disconnect())

const current = ref<string>('cart')
const quantities = ref<Record<string, number>>(Object.fromEntries(products.map(item => [item.id, item.initial])))
const promoInput = ref('')
const promoWasChecked = ref(false)
const appliedPromo = ref<string>()
const email = ref('')
const firstName = ref('')
const lastName = ref('')
const country = ref('us')
const address = ref('')
const apartment = ref('')
const city = ref('')
const state = ref('')
const postalCode = ref('')
const delivery = ref('standard')
const deliveryNote = ref('')
const isGift = ref(false)
const cardNumber = ref('')
const cardName = ref('')
const expiry = ref('')
const cvc = ref('')
const billingMatches = ref(true)
const attempted = ref<Set<string>>(new Set())
const complete = ref(false)
const checkoutReceipt = useTemplateRef<HTMLHeadingElement>('receipt')
const postalRule = computed(() => postcodes[country.value] ?? postcodes.us)
const items = computed(() => products.map(product => ({ ...product, quantity: quantities.value[product.id] ?? 0 })).filter(item => item.quantity > 0))
const subtotal = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
const promo = computed(() => appliedPromo.value ? promos[appliedPromo.value] : undefined)
const discount = computed(() => promo.value ? subtotal.value * promo.value.rate : 0)
const deliveryOption = computed(() => deliveryOptions.find(option => option.value === delivery.value) ?? deliveryOptions[0])
const shipping = computed(() => subtotal.value - discount.value >= 300 && delivery.value === 'standard' ? 0 : deliveryOption.value.price)
const tax = computed(() => (subtotal.value - discount.value) * .08)
const total = computed(() => subtotal.value - discount.value + shipping.value + tax.value)
const itemCount = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))
const money = (value: number) => `$${value.toFixed(2)}`
function errorsFor(stepId: string): Record<string, string> {
  const result: Record<string, string> = {}
  if (stepId === 'cart' && !items.value.length) result.items = 'Your cart is empty.'
  if (stepId === 'shipping') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value)) result.email = 'Enter an email address for order updates.'
    if (!firstName.value.trim()) result.firstName = 'Required'
    if (!lastName.value.trim()) result.lastName = 'Required'
    if (!address.value.trim()) result.address = 'Required'
    if (!city.value.trim()) result.city = 'Required'
    if (country.value === 'us' && !state.value) result.state = 'Required'
    if (!postalRule.value.pattern.test(postalCode.value.trim())) result.postalCode = postalRule.value.error
  }
  if (stepId === 'delivery' && delivery.value === 'overnight' && country.value !== 'us') result.delivery = 'Overnight delivery is only available in the US.'
  if (stepId === 'payment') {
    if (cardNumber.value.replace(/\s/g, '').length < 15) result.cardNumber = 'Enter the full card number.'
    if (!cardName.value.trim()) result.cardName = 'Enter the name printed on the card.'
    if (!/^\d{2}\s?\/\s?\d{2}$/.test(expiry.value.trim())) result.expiry = 'Use MM/YY.'
    if (!/^\d{3,4}$/.test(cvc.value.trim())) result.cvc = '3 or 4 digits.'
  }
  return result
}
const errors = computed<Record<string, string>>(() => errorsFor(current.value ?? 'cart'))
const showError = (field: string) => attempted.value.has(current.value ?? '') ? errors.value[field] : undefined
const summary = computed(() => [
  { id: 'subtotal', label: 'Subtotal', value: money(subtotal.value) },
  ...(promo.value ? [{ id: 'promo', label: promo.value.label, value: `−${money(discount.value)}` }] : []),
  { id: 'shipping', label: `${deliveryOption.value.label} delivery`, value: shipping.value === 0 ? 'Free' : money(shipping.value) },
  { id: 'tax', label: 'Estimated tax', value: money(tax.value) },
  { id: 'total', label: 'Total', value: money(total.value) },
])

function validate(step: WizardStep) {
  attempted.value = new Set([...attempted.value, step.id])
  const problems = Object.values(errorsFor(step.id))
  return problems.length ? `${problems.length === 1 ? 'One problem' : `${problems.length} problems`} above need fixing first.` : undefined
}
function applyPromo() {
  const code = promoInput.value.trim().toUpperCase()
  promoWasChecked.value = Boolean(code)
  appliedPromo.value = promos[code] ? code : undefined
}
function changePromo(value: string | undefined) { promoInput.value = value ?? ''; promoWasChecked.value = false; appliedPromo.value = undefined }
function setQuantity(id: string, value: number | null | undefined) { if (value !== undefined && value !== null) quantities.value = { ...quantities.value, [id]: value } }
function reset() {
  quantities.value = Object.fromEntries(products.map(item => [item.id, item.initial])); current.value = 'cart'; promoInput.value = ''; appliedPromo.value = undefined
  email.value = ''; firstName.value = ''; lastName.value = ''; country.value = 'us'; address.value = ''; apartment.value = ''; city.value = ''; state.value = ''; postalCode.value = ''
  delivery.value = 'standard'; deliveryNote.value = ''; isGift.value = false; cardNumber.value = ''; cardName.value = ''; expiry.value = ''; cvc.value = ''; billingMatches.value = true
  attempted.value = new Set(); complete.value = false
}
function finished() { complete.value = true; requestAnimationFrame(() => checkoutReceipt.value?.focus({ preventScroll: true })) }
</script>

<template>
  <section ref="host" class="checkout" :class="{ 'checkout--narrow': narrow }">
    <div class="checkout__layout">
      <aside v-if="narrow" class="checkout__summary" aria-label="Order summary"><SCard>
        <details><summary>Order summary · {{ money(total) }}</summary><div class="checkout__summary-body"><ul class="checkout__summary-items"><li v-for="item in items" :key="item.id"><span>{{ item.name }} × {{ item.quantity }}</span><strong>{{ money(item.price * item.quantity) }}</strong></li></ul><SMetadataList :items="summary" /><SBanner v-if="subtotal - discount < 300" tone="info" title="You’re close to free standard shipping." :description="`${money(300 - (subtotal - discount))} away from free standard shipping`" /></div></details>
      </SCard></aside>

      <main class="checkout__main">
        <header class="checkout__header"><div><SText type="supporting">ASTRYX · COMMERCE</SText><h1>Checkout</h1></div><span class="checkout__secure" aria-label="Secure checkout">⌑ <span>Secure checkout</span></span></header>
        <SFormWizard v-if="!complete" v-model="current" :steps="steps" :validate="validate" navigation="validated" error-placement="footer" previous-placement="start" label="Checkout progress" previous-label="Back" start-previous-label="Continue shopping" :back-disabled-at-start="false" next-label="Continue" :finish-label="`Pay ${money(total)}`" @finish="finished">
          <template #error-footer="{ message }"><SFieldStatus type="error" variant="detached" :message="message" /></template>
          <template #default="{ step }">
            <section v-if="step.id === 'cart'" class="checkout__step">
              <h2>Review your cart</h2>
              <p v-if="!items.length">Your cart is empty.</p>
              <ul v-else class="checkout__items"><li v-for="item in items" :key="item.id">
                <SImage class="checkout__image" :src="item.image" :alt="item.name" :width="80" :height="80" />
                <div class="checkout__item-info"><div class="checkout__item-heading"><strong>{{ item.name }}</strong><SBadge v-if="item.limited" tone="warning" label="Limited" /><strong>{{ money(item.price * item.quantity) }}</strong></div><SText type="supporting">{{ item.variant }} · {{ money(item.price) }} each</SText>
                  <div class="checkout__quantity"><SNumberStepper :model-value="item.quantity" :label="`Quantity of ${item.name}`" :name="`quantity-${item.id}`" :min="0" :max="10" :increase-label="`Increase ${item.name} quantity`" :decrease-label="`Decrease ${item.name} quantity`" @update:model-value="setQuantity(item.id, $event)" /><SButton variant="ghost" @click="setQuantity(item.id, 0)">Remove</SButton></div>
                </div>
              </li></ul>
              <p v-if="showError('items')" class="checkout__field-error" role="alert">{{ showError('items') }}</p>
              <div class="checkout__promo"><SInput :model-value="promoInput" label="Promo code" placeholder="WELCOME10" :error="promoInput.trim() && promoWasChecked && !appliedPromo ? 'That promo code is not valid.' : appliedPromo ? `${promo.label} applied.` : undefined" @update:model-value="changePromo" @keydown.enter.prevent="applyPromo"/><SButton variant="secondary" :disabled="!promoInput.trim()" @click="applyPromo">Apply</SButton></div>
              <p v-if="promoInput.trim() && !promoWasChecked && !appliedPromo" class="checkout__hint">Press Apply to check this code.</p>
            </section>

            <section v-else-if="step.id === 'shipping'" class="checkout__step">
              <h2>Where should it go?</h2><p>Delivery options and tax are calculated from this address.</p>
              <SInput v-model="email" label="Email" name="email" type="email" placeholder="you@example.com" description="Order confirmation and tracking go here." :error="showError('email')" />
              <div class="checkout__fields"><SInput v-model="firstName" label="First name" :error="showError('firstName')"/><SInput v-model="lastName" label="Last name" :error="showError('lastName')"/></div>
              <SSelect v-model="country" label="Country" name="country" :options="countries" />
              <SInput v-model="address" label="Street address" placeholder="123 Main Street" :error="showError('address')" />
              <SInput v-model="apartment" label="Apartment, suite, etc." optional />
              <div class="checkout__fields"><SInput v-model="city" label="City" :error="showError('city')"/><SSelect v-if="country === 'us'" v-model="state" label="State" placeholder="Select state" :options="states" :error="showError('state')"/><SInput v-model="postalCode" :label="postalRule.label" :placeholder="postalRule.placeholder" :error="showError('postalCode')" /></div>
            </section>

            <section v-else-if="step.id === 'delivery'" class="checkout__step">
              <h2>How fast do you need it?</h2><p>Estimates run from the day the order ships, usually 1–3 business days after you place it.</p>
              <SRadioGroup v-model="delivery" name="delivery" label="Delivery method" :error="showError('delivery')"><SRadio v-for="option in deliveryOptions" :key="option.value" :value="option.value"><span class="checkout__radio-label"><span><strong>{{ option.label }}</strong><small>{{ option.window }}</small></span><strong>{{ option.value === 'standard' && subtotal - discount >= 300 ? 'Free' : money(option.price) }}</strong></span></SRadio></SRadioGroup>
              <hr><SCheckbox v-model="isGift" name="gift">This is a gift</SCheckbox>
              <STextArea v-model="deliveryNote" :label="isGift ? 'Gift message' : 'Delivery instructions'" :placeholder="isGift ? 'Happy birthday — hope these get plenty of use.' : 'Leave with the neighbour at number 14.'" :description="isGift ? 'Printed on a card. Prices are left off the packing slip.' : 'Passed to the carrier where they support it.'" :rows="3" :maxlength="240" />
            </section>

            <section v-else class="checkout__step">
              <h2>Payment</h2><p>This template validates payment details and completes locally. No card is charged.</p>
              <SInput v-model="cardNumber" label="Card number" placeholder="4242 4242 4242 4242" autocomplete="off" :error="showError('cardNumber')" />
              <SInput v-model="cardName" label="Name on card" autocomplete="off" :error="showError('cardName')" />
              <div class="checkout__fields checkout__fields--short"><SInput v-model="expiry" label="Expiry" placeholder="MM/YY" :error="showError('expiry')"/><SInput v-model="cvc" label="CVC" placeholder="123" :description="`Three digits on the back of the card, or four on the front for American Express.`" :error="showError('cvc')"/></div>
              <hr><SCheckbox v-model="billingMatches">Billing address matches the shipping address</SCheckbox>
              <SBanner v-if="!billingMatches" tone="info" title="Connect a billing-address step" description="This local example does not collect a separate billing address or send payment. Add that flow with your payment provider." />
            </section>
          </template>
          <template #summary="{ step }">{{ step.id === 'shipping' ? `${firstName} ${lastName}` : step.id === 'delivery' ? deliveryOption.label : 'Complete' }}</template>
        </SFormWizard>
        <div v-else class="checkout__complete" role="status"><SBanner tone="success" title="Order confirmed" :description="`This local example completed an order for ${money(total)}. No payment was sent.`"/><h2 ref="receipt" tabindex="-1">Thanks for your order</h2><SText type="supporting">The completion is stored in this page’s component state so the template ends in a real, reviewable outcome.</SText><SButton variant="secondary" @click="reset">Start a new order</SButton></div>
      </main>

      <aside v-if="!narrow" class="checkout__summary" aria-label="Order summary"><SCard><div class="checkout__summary-head"><strong>Order summary</strong><SBadge tone="neutral" :label="`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`" /></div><ul class="checkout__summary-items"><li v-for="item in items" :key="item.id"><span>{{ item.name }} × {{ item.quantity }}</span><strong>{{ money(item.price * item.quantity) }}</strong></li></ul><hr><SMetadataList :items="summary" /><SBanner v-if="subtotal - discount < 300" tone="info" title="You’re close to free standard shipping." :description="`${money(300 - (subtotal - discount))} away from free standard shipping`" /></SCard></aside>
    </div>
  </section>
</template>

<style scoped>
.checkout{container-type:inline-size;max-width:1000px;margin:0 auto;padding:24px;color:var(--sy-text)}.checkout__layout{display:grid;grid-template-columns:minmax(0,1fr);gap:28px}.checkout__main{min-width:0}.checkout__header{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px}.checkout__header h1{margin:4px 0;font-size:30px}.checkout__secure{display:flex;align-items:center;gap:8px;color:var(--sy-text-muted);font-size:14px}.checkout__summary{min-width:0}.checkout__summary :deep(.sy-card){padding:20px}.checkout__summary-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.checkout__summary-items,.checkout__items{list-style:none;margin:0;padding:0}.checkout__summary-items{display:grid;gap:12px}.checkout__summary-items li{display:flex;justify-content:space-between;gap:12px;font-size:14px}.checkout__summary :deep(.sy-banner){margin-top:16px}.checkout__step{display:grid;gap:18px}.checkout__step h2{margin:0;font-size:22px}.checkout__step>p{margin:0;color:var(--sy-text-muted)}.checkout__items{display:grid;gap:18px}.checkout__items li{display:flex;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:1px solid var(--sy-border)}.checkout__image{width:80px;height:80px;object-fit:cover;border-radius:var(--sy-radius-sm)}.checkout__item-info{flex:1;min-width:0}.checkout__item-heading{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}.checkout__quantity{display:flex;align-items:center;gap:12px;margin-top:12px}.checkout__promo{display:flex;align-items:flex-end;gap:12px}.checkout__promo :deep(.sy-input){flex:1}.checkout__hint{margin:-12px 0 0;color:var(--sy-text-muted);font-size:13px}.checkout__field-error{margin:0;color:var(--sy-danger);font-size:14px}.checkout__fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.checkout__fields--short{grid-template-columns:repeat(2,minmax(120px,180px))}.checkout__radio-label{width:100%;display:flex;justify-content:space-between;gap:14px}.checkout__radio-label small{display:block;color:var(--sy-text-muted);margin-top:3px}.checkout__step hr,.checkout__summary hr{width:100%;border:0;border-top:1px solid var(--sy-border)}.checkout__complete{display:grid;gap:18px}.checkout__complete h2{margin:0}.checkout__summary details>summary{cursor:pointer;font-weight:650;list-style:none}.checkout__summary details>summary::-webkit-details-marker{display:none}.checkout__summary-body{display:grid;gap:16px;padding-top:16px}.checkout__summary-body :deep(.sy-banner){margin:0}.checkout__summary-body :deep(.sy-metadata-list){min-width:0}@container (min-width:901px){.checkout__layout{grid-template-columns:minmax(0,1fr) 360px;gap:32px}.checkout__summary{position:sticky;top:var(--sy-layout-sticky-top,24px);align-self:start}}@container (max-width:560px){.checkout{padding:16px}.checkout__fields{grid-template-columns:minmax(0,1fr)}.checkout__items li{gap:10px}.checkout__image{width:64px;height:64px}.checkout__item-heading{align-items:flex-start}.checkout__fields--short{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
