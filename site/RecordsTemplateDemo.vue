<script setup lang="ts">
import { computed, ref } from 'vue'
import { SBadge, SButton, SCanvasEditor, SCard, SDialog, SDisclosure, SKanban, SMetadataList,
  SSelect, SThumbnail, type CanvasDocument } from '../src'

// The poster uses the pinned Astryx canvas-editor document names, copy, and image.
const props = defineProps<{ kind: string }>()
const kind = props.kind

const designs = ref<readonly CanvasDocument[]>([
  { id: 'poster', label: 'Salzburg poster', width: 1080, height: 1920, layers: [
    { id: 'headline', label: 'Headline', kind: 'text', x: 56, y: 136, width: 968, height: 300, rotation: 0, text: 'A weekend in Salzburg', fill: '#111111', fontSize: 112 },
    { id: 'dateline', label: 'Dateline', kind: 'text', x: 56, y: 56, width: 968, height: 56, rotation: 0, text: 'March 14–16 · Austria', fill: '#111111', fontSize: 26 },
    { id: 'photo', label: 'Photo', kind: 'image', x: 0, y: 0, width: 1080, height: 1920, rotation: 0, text: 'The Salzach river and old town rooftops at dusk', src: '/astryx-assets/moody-scene-vertical-1.png', fill: '#d7c8aa' },
  ] },
  { id: 'brand', label: 'Brand sheet', width: 1080, height: 1350, layers: [
    { id: 'brand-background', label: 'Background', kind: 'shape', x: 48, y: 48, width: 984, height: 1254, fill: '#f2eee7' },
    { id: 'brand-title', label: 'Brand title', kind: 'text', x: 112, y: 150, width: 840, height: 120, text: 'SALZBURG', fill: '#263a2c', fontSize: 88 },
    { id: 'brand-caption', label: 'Color palette', kind: 'text', x: 112, y: 300, width: 600, height: 44, text: 'Alpine green · cream · charcoal', fill: '#4c584b', fontSize: 28 },
  ] },
  { id: 'draft', label: 'Untitled draft', width: 900, height: 1200, layers: [
    { id: 'draft-bg', label: 'Canvas', kind: 'shape', x: 80, y: 80, width: 740, height: 1040, fill: '#e7e8e4' },
    { id: 'draft-note', label: 'Draft title', kind: 'text', x: 144, y: 180, width: 600, height: 100, text: 'A new layout', fill: '#292d29', fontSize: 56 },
  ] },
])

const lanes = [
  { id: 'todo', title: 'To-do' }, { id: 'in-progress', title: 'In progress' },
  { id: 'in-review', title: 'In review' }, { id: 'done', title: 'Done' },
]
interface WorkItem { id: string; lane: string; ref: string; priority: 'high' | 'medium' | 'low'; title: string; description: string; lastEdited: string; dueDate: string }
const tasks = ref<readonly WorkItem[]>([
  { id: 't1', lane: 'todo', ref: 'Task 4821', priority: 'low', title: 'Draft project kickoff brief', description: 'Write a short brief outlining goals, scope, and success criteria for the upcoming project.', lastEdited: '2h ago', dueDate: 'Jul 8' },
  { id: 't2', lane: 'todo', ref: 'Task 4842', priority: 'low', title: 'Collect feedback from stakeholders', description: 'Gather input from key stakeholders and summarize the main themes for the next review.', lastEdited: '1d ago', dueDate: 'Jul 11' },
  { id: 'p1', lane: 'in-progress', ref: 'Task 4825', priority: 'high', title: 'Design the landing page layout', description: 'Create a first-pass layout for the landing page and share it for early feedback.', lastEdited: '18m ago', dueDate: 'Jul 3' },
  { id: 'p2', lane: 'in-progress', ref: 'Task 4833', priority: 'medium', title: 'Set up the project workspace', description: 'Configure the shared workspace and invite the team so everyone has access.', lastEdited: '5m ago', dueDate: 'Jul 4' },
  { id: 'r1', lane: 'done', ref: 'Task 4788', priority: 'low', title: 'Write the weekly status update', description: 'Summarize progress, blockers, and next steps in a short update for the team.', lastEdited: 'Yesterday', dueDate: 'Jul 1' },
  { id: 'r2', lane: 'done', ref: 'Task 4789', priority: 'high', title: 'Prepare the demo walkthrough', description: 'Put together a short walkthrough covering the main features for the demo.', lastEdited: '3d ago', dueDate: 'Jun 30' },
  { id: 'r3', lane: 'done', ref: 'Task 4790', priority: 'medium', title: 'Review and merge open changes', description: 'Go through the pending changes, leave comments, and merge the ones that are ready.', lastEdited: '4d ago', dueDate: 'Jun 28' },
])
const activeTask = ref<string>()
const task = computed(() => tasks.value.find(item => item.id === activeTask.value))
function selectTask(item: WorkItem) { activeTask.value = item.id }
function moveLane(lane: string) { if (task.value) tasks.value = tasks.value.map(item => item.id === task.value?.id ? { ...item, lane } : item) }

// Products, quantity, activity and invoice values follow the pinned order-detail fixture.
const products = [
  { name: 'Solstice Mug', details: 'Glaze: Snow · Finish: Matte', price: 89, qty: 1, image: '/astryx-assets/light-product-1.png' },
  { name: 'Ember Bowl', details: 'Glaze: Sage · Size: 6 in', price: 42, qty: 2, image: '/astryx-assets/light-product-2.png' },
  { name: 'Terra Cup', details: 'Glaze: Oat · Size: 14 in', price: 65, qty: 1, image: '/astryx-assets/light-product-3.png' },
  { name: 'Dawn Plate Set', details: 'Glaze: Charcoal · Capacity: 3 oz', price: 34, qty: 3, image: '/astryx-assets/light-product-4.png' },
  { name: 'Kiln Salad Bowl', details: 'Glaze: Snow · Height: 8 in', price: 78, qty: 1, image: '/astryx-assets/light-product-5.png' },
]
const subtotal = products.reduce((sum, item) => sum + item.price * item.qty, 0)
const discount = 15
const tax = Math.round((subtotal - discount) * 0.0825 * 100) / 100
const total = subtotal - discount + tax
const money = (amount: number) => `$${amount.toFixed(2)}`
const activity = [
  { user: 'Jane Doe', text: 'placed order #1001', time: 'Feb 23 at 9:12 AM', reactions: 2 },
  { user: 'Alex Rivera', text: "Customer requested gift wrapping for the mug & plate set. I've added a note to the packing slip — warehouse team should wrap in recycled kraft paper.", time: 'Feb 23 at 10:45 AM', reactions: 3 },
  { user: 'System', text: 'Payment verified via Visa ...7482 · Fraud check passed — low risk', time: 'Feb 23 at 11:30 AM', reactions: 0 },
  { user: 'Alex Rivera', text: 'marked order as ready for fulfillment', time: 'Feb 23 at 2:15 PM', reactions: 1 },
]
const delivered = ref(false)
const refundOpen = ref(false)
const invoiceSent = ref(false)
const message = ref('')
function sendInvoice() { invoiceSent.value = true; message.value = 'Invoice sent to janedoe@email.com.' }
function confirmRefund() { refundOpen.value = false; message.value = 'Demo: the refund would be issued here.' }
</script>

<template>
  <SCanvasEditor v-if="kind === 'canvas-editor'" v-model="designs" label="Canvas editor"
    :labels="{ documents: 'Documents', layers: 'Layers', properties: 'Properties', zoom: 'Zoom', x: 'X position', y: 'Y position', rotation: 'Rotation',
      size: 'Font size', text: 'Text', opacity: 'Opacity', blur: 'Blur', contrast: 'Contrast', empty: 'No documents' }" />

  <section v-else-if="kind === 'kanban-board'" class="records-template" aria-label="Sprint board">
    <header class="records-template__toolbar"><div><h2>Sprint board</h2><p>Move work items through the sprint.</p></div><SBadge tone="info">{{ tasks.length }} items</SBadge></header>
    <SKanban v-model:items="tasks" label="Sprint board" :columns="lanes" :get-key="item => item.id" :get-column="item => item.lane"
      :set-column="(item, lane) => ({ ...item, lane })" :get-title="item => item.title" column-width="18.75rem" column-height="24rem"
      empty-text="Nothing in this lane yet" move-label="Move work item" drop-text="Move here" @activate="selectTask">
      <template #card="{ item }"><div class="records-template__task"><div><span>{{ item.ref }}</span><SBadge :tone="item.priority === 'high' ? 'error' : item.priority === 'medium' ? 'warning' : 'teal'">{{ item.priority }}</SBadge></div><strong>{{ item.title }}</strong><p>{{ item.description }}</p><small>Edited {{ item.lastEdited }} · Due {{ item.dueDate }}</small></div></template>
    </SKanban>
    <aside v-if="task" class="records-template__panel" aria-live="polite"><h3>{{ task.title }}</h3><p>{{ task.description }}</p><SSelect :model-value="task.lane" :options="lanes.map(lane => ({ value: lane.id, label: lane.title }))" label="Status" @update:model-value="moveLane" /></aside>
  </section>

  <section v-else class="detail-page" aria-label="Order detail page">
    <header class="detail-page__header"><div><p>Orders / #1001</p><h2>Order #1001</h2><span>Placed Feb 23 · Jane Doe</span></div><div class="detail-page__actions"><SBadge tone="success">{{ delivered ? 'Fulfilled' : 'Paid' }}</SBadge><SButton variant="ghost" @click="refundOpen = true">Refund</SButton><SButton variant="secondary" @click="sendInvoice">{{ invoiceSent ? 'Invoice sent' : 'Send invoice' }}</SButton><SButton :disabled="delivered" @click="delivered = true">Create shipping label</SButton></div></header>
    <div class="detail-page__grid"><main class="detail-page__main">
      <section class="detail-page__panel"><header><h3>Items</h3><span>{{ products.length }} products</span></header><ul class="detail-page__products"><li v-for="product in products" :key="product.name"><SThumbnail :src="product.image" :alt="product.name" :label="product.name"/><div><strong>{{ product.name }}</strong><p>{{ product.details }}</p></div><div class="detail-page__price"><strong>{{ money(product.price * product.qty) }}</strong><span>{{ money(product.price) }} × {{ product.qty }}</span></div></li></ul></section>
      <section class="detail-page__panel"><header><h3>Invoice</h3><SBadge tone="success">Paid</SBadge></header><SMetadataList :items="[{id:'subtotal',label:'Subtotal · 5 items',value:money(subtotal)},{id:'discount',label:'Discount · NEW15',value:'− '+money(discount)},{id:'shipping',label:'Shipping · Free',value:money(0)},{id:'tax',label:'Tax',value:money(tax)},{id:'total',label:'Total',value:money(total)},{id:'payment',label:'Paid by customer · Visa ...7482',value:money(total)}]"/></section>
      <section class="detail-page__panel"><header><h3>Timeline</h3><SButton variant="ghost" size="sm">Filters</SButton></header><ol class="detail-page__timeline"><li v-for="event in activity" :key="event.time"><SCard variant="muted" padding="sm"><strong>{{ event.user }}</strong><p>{{ event.text }}</p></SCard><span>{{ event.time }}<template v-if="event.reactions"> · {{ event.reactions }} reactions</template></span></li></ol></section>
    </main><aside class="detail-page__aside"><SDisclosure title="Notes"><p>Customer is a repeat buyer — 3rd order this quarter. Prefers snow and oat glazes. Requested gift wrapping for the mug set. Ships to a residential address in CA.</p></SDisclosure><SDisclosure title="Customer"><SMetadataList :items="[{id:'name',label:'Name',value:'Jane Doe'},{id:'address',label:'Address',value:'321 Smith Road, CA 38238'},{id:'phone',label:'Phone',value:'234-'},{id:'email',label:'Email',value:'janedoe@email.com'},{id:'billing',label:'Billing address',value:'Same as shipping address'}]"/></SDisclosure><SDisclosure title="Fraud analysis"><p>Low risk · Payment verified via Visa ending 7482.</p></SDisclosure></aside></div>
    <SDialog v-model:open="refundOpen" title="Refund this order?" dismiss-label="Cancel"><p>This demo won't issue a refund.</p><template #footer><SButton variant="secondary" @click="refundOpen = false">Cancel</SButton><SButton variant="danger" @click="confirmRefund">Refund</SButton></template></SDialog>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>

<style scoped>
.records-template,.records-template__panel{display:grid;align-content:start;min-width:0;gap:var(--sy-space-3)}.records-template :is(h2,h3,p){margin:0}
.records-template__toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--sy-space-3)}.records-template__toolbar p{margin-top:.35rem;color:var(--sy-color-text-secondary)}.records-template__panel{border:1px solid var(--sy-border);border-radius:var(--sy-radius-md);padding:var(--sy-space-4)}
.records-template__task{display:grid;gap:.55rem;text-align:start}.records-template__task>div{display:flex;justify-content:space-between;align-items:center}.records-template__task p,.records-template__task small{color:var(--sy-color-text-secondary)}
.detail-page{display:grid;gap:var(--sy-space-4);min-width:0}.detail-page h2,.detail-page h3,.detail-page p{margin:0}.detail-page__header{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}.detail-page__header>div:first-child{display:grid;gap:.25rem}.detail-page__header>div:first-child>p,.detail-page__header>div:first-child>span{color:var(--sy-color-text-secondary)}.detail-page__actions{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem}.detail-page__grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(16rem,1fr);gap:var(--sy-space-4);align-items:start}.detail-page__main,.detail-page__aside{display:grid;gap:var(--sy-space-4);min-width:0}.detail-page__panel{display:grid;gap:var(--sy-space-3);padding:var(--sy-space-4);border:1px solid var(--sy-border);border-radius:var(--sy-radius-md)}.detail-page__panel>header{display:flex;align-items:center;justify-content:space-between;gap:1rem}.detail-page__products{list-style:none;margin:0;padding:0;display:grid;gap:var(--sy-space-3)}.detail-page__products li{display:grid;grid-template-columns:3.5rem minmax(0,1fr) auto;gap:var(--sy-space-3);align-items:center}.detail-page__products p,.detail-page__price span,.detail-page__timeline>li>span{color:var(--sy-color-text-secondary)}.detail-page__price{display:grid;text-align:end}.detail-page__timeline{list-style:none;margin:0;padding:0;display:grid;gap:var(--sy-space-3)}.detail-page__timeline p{margin-top:.35rem}.detail-page__timeline>li>span{display:block;margin:.4rem .75rem 0;font-size:.875rem}
@media(max-width:700px){.detail-page__grid{grid-template-columns:minmax(0,1fr)}.detail-page__products li{grid-template-columns:3rem minmax(0,1fr) auto}}
</style>
