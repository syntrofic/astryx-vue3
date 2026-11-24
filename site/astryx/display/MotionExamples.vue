<script setup lang="ts">
// Adapted from Astryx 0.7.17 examples; local motion primitives provide the same jobs.
import { computed, onScopeDispose, ref, watch } from 'vue'
import { SButton, SStack, SText, createAnimator, createDragToSnapPoints, createPanGesture,
  useAnimator, useDragToSnapPoints, usePanGesture } from '../../../src'

const props = defineProps<{ example: string }>()
const deck = [
  { face: 'A♠', name: 'Ace of spades' }, { face: 'K♥', name: 'King of hearts' },
  { face: 'Q♣', name: 'Queen of clubs' }, { face: 'J♦', name: 'Jack of diamonds' },
]
const places = ['Hand', 'Table', 'Discard pile']
const snapPoints = [0, 110, 220]
const cardIndex = ref(0)
const status = ref('')
const dragging = ref(false)
const animatorNode = ref<HTMLElement | null>(null)
const animator = useAnimator(animatorNode)
const dragStart = ref<{ x: number; y: number; time: number } | null>(null)
let samples: Array<{ x: number; y: number; time: number }> = []
const shownCard = computed(() => deck[cardIndex.value % deck.length])
let discarding = false

function onCardDown(event: PointerEvent) {
  if (discarding || !animatorNode.value) return
  animatorNode.value.setPointerCapture(event.pointerId)
  const current = animator.get()
  animator.set({ x: current.x, y: current.y, rotate: current.rotate })
  dragStart.value = { x: event.clientX - current.x, y: event.clientY - current.y, time: event.timeStamp }
  samples = []
  dragging.value = true
}
function onCardMove(event: PointerEvent) {
  if (!dragStart.value) return
  const x = event.clientX - dragStart.value.x
  const y = event.clientY - dragStart.value.y
  samples.push({ x, y, time: event.timeStamp })
  animator.set({ x, y, rotate: x / 18 })
}
function releaseVelocity(at: number) {
  const recent = samples.filter(point => at - point.time <= 80)
  const first = recent[0]
  const last = recent.at(-1)
  if (!first || !last || first.time === last.time) return { x: 0, y: 0 }
  const seconds = (last.time - first.time) / 1000
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds }
}
async function dealNext() {
  const name = shownCard.value.name
  status.value = `${name} discarded. ${deck[(cardIndex.value + 1) % deck.length].name} dealt.`
  cardIndex.value += 1
  animator.set({ x: 0, y: 0, rotate: 0, scale: .9, opacity: 0 })
  discarding = false
  await animator.animate({ scale: 1, opacity: 1 })
}
async function throwCard(vx: number, vy: number) {
  if (discarding) return
  discarding = true
  dragStart.value = null
  dragging.value = false
  const speed = Math.hypot(vx, vy)
  const boost = speed < 1600 ? 1600 / Math.max(speed, 1) : 1
  void animator.decay({ x: speed < 1 ? 1600 : vx * boost, y: vy * boost })
  await animator.animate({ opacity: 0 })
  await dealNext()
}
function onCardUp(event: PointerEvent) {
  if (!dragStart.value) return
  const velocity = releaseVelocity(event.timeStamp)
  dragStart.value = null
  dragging.value = false
  if (Math.abs(velocity.x) > 1000) void throwCard(velocity.x, velocity.y)
  else void animator.animate({ x: 0, y: 0, rotate: 0 }, { velocity })
}
function onCardCancel() {
  if (!dragStart.value) return
  dragStart.value = null
  dragging.value = false
  void animator.animate({ x: 0, y: 0, rotate: 0 })
}
async function discardWithButton() {
  if (discarding) return
  discarding = true
  dragStart.value = null
  dragging.value = false
  await animator.animate({ x: 400, opacity: 0 })
  await dealNext()
}

const vanillaNode = ref<HTMLElement | null>(null)
let vanillaAnimator: ReturnType<typeof createAnimator> | undefined
watch([() => props.example, vanillaNode], ([example, node], _, cleanup) => {
  if (example !== 'AnimatorPlayingCardsVanilla' || !node) return
  const animation = createAnimator(node)
  vanillaAnimator = animation
  cleanup(() => { animation.dispose(); if (vanillaAnimator === animation) vanillaAnimator = undefined })
}, { flush: 'post' })
function animateFactoryCard() {
  const card = vanillaAnimator
  if (!card) return
  const leaving = card.animate('throw', [{ transform: 'translateX(0) rotate(0deg)', opacity: 1 },
    { transform: 'translateX(240px) rotate(18deg)', opacity: 0 }], { role: 'exit', fill: 'forwards' })
  void leaving.finished.then(() => {
    card.cancel('throw')
    card.animate('deal', [{ transform: 'translateY(12px) scale(.9)', opacity: .25 },
      { transform: 'translateY(0) scale(1)', opacity: 1 }], { role: 'enter', fill: 'both' })
  }, () => {})
}

const snapHookNode = ref<HTMLElement | null>(null)
const hookPlace = ref(0)
const hookSnap = useDragToSnapPoints(snapHookNode, { axis: 'x', points: snapPoints, flickThreshold: 1008,
  onSettle: point => { hookPlace.value = Math.max(0, snapPoints.indexOf(point)) } })
const snapFactoryNode = ref<HTMLElement | null>(null)
const factoryPlace = ref(0)
let factorySnap: ReturnType<typeof createDragToSnapPoints> | undefined
watch([() => props.example, snapFactoryNode], ([example, node], _, cleanup) => {
  if (example !== 'DragToSnapPointsCardVanilla' || !node) return
  const control = createDragToSnapPoints(node, { axis: 'horizontal', points: snapPoints, flickThreshold: 1008,
    onSettle: point => { factoryPlace.value = Math.max(0, snapPoints.indexOf(point)) } })
  factorySnap = control
  cleanup(() => { control.dispose(); if (factorySnap === control) factorySnap = undefined })
}, { flush: 'post' })

const hookPanNode = ref<HTMLElement | null>(null)
const factoryPanNode = ref<HTMLElement | null>(null)
const hookPan = ref({ x: 0, y: 0, held: false })
const factoryPan = ref({ x: 0, y: 0, held: false })
usePanGesture(hookPanNode, { onPan: ({ state, translation }) => {
  hookPan.value = state === 'began' || state === 'changed' ? { ...translation, held: true } : { x: 0, y: 0, held: false }
} })
watch([() => props.example, factoryPanNode], ([example, node], _, cleanup) => {
  if (example !== 'PanDraggableBox' || !node) return
  const release = createPanGesture(node, {
    onStart: () => { factoryPan.value = { ...factoryPan.value, held: true } },
    onMove: ({ x, y }) => { factoryPan.value = { x, y, held: true } },
    onEnd: () => { factoryPan.value = { x: 0, y: 0, held: false } },
  })
  cleanup(release)
}, { flush: 'post' })

const playingCardNode = ref<HTMLElement | null>(null)
const playCardIndex = ref(0)
const playCardPose = ref({ x: 0, y: 0, motion: 'rest' as 'rest' | 'settle' | 'thrown' })
const playCard = computed(() => deck[playCardIndex.value % deck.length])
let throwing = false
let ignoreCardPan = false
usePanGesture(playingCardNode, { onPan: ({ state, translation, velocity }) => {
  if (state === 'began') ignoreCardPan = throwing
  if (ignoreCardPan) return
  if (state === 'began' || state === 'changed') playCardPose.value = { ...translation, motion: 'rest' }
  else if (state === 'ended' && Math.abs(velocity.x) > 1000) discardPlayingCard(Math.sign(velocity.x) || 1)
  else playCardPose.value = { x: 0, y: 0, motion: 'settle' }
} })
function discardPlayingCard(direction: number) {
  if (throwing) return
  throwing = true
  ignoreCardPan = true
  const name = playCard.value.name
  playCardPose.value = { x: direction * 160, y: 0, motion: 'thrown' }
  const element = playingCardNode.value
  const deal = () => {
    status.value = `${name} discarded.`
    playCardIndex.value += 1
    playCardPose.value = { x: 0, y: 0, motion: 'rest' }
    throwing = false
    ignoreCardPan = false
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !element) { deal(); return }
  requestAnimationFrame(() => { void Promise.allSettled(element.getAnimations().map(animation => animation.finished)).then(deal) })
}
onScopeDispose(() => { factorySnap?.dispose(); vanillaAnimator?.dispose() })
</script>

<template>
  <SStack v-if="example === 'AnimatorPlayingCards'" direction="vertical" :gap="12" :width="320" max-width="100%">
    <SText type="supporting">Drag the card. A quick horizontal release throws it; a gentle release springs it back. The discard button offers a keyboard path.</SText>
    <div class="motion-stage">
      <div ref="animatorNode" class="playing-card" role="img" :aria-label="shownCard.name" @pointerdown="onCardDown" @pointermove="onCardMove"
        @pointerup="onCardUp" @pointercancel="onCardCancel">{{ shownCard.face }}</div>
    </div>
    <SButton label="Discard the top card" @click="discardWithButton" />
    <SText class="sr-only" role="status">{{ status }}</SText>
  </SStack>

  <SStack v-else-if="example === 'AnimatorPlayingCardsVanilla'" direction="vertical" :gap="12" :width="320" max-width="100%">
    <SText type="supporting">A DOM factory owns this element’s entry and exit animations. Press the button to replace the throw with a deal animation.</SText>
    <div class="motion-stage"><div ref="vanillaNode" class="playing-card">Q♥</div></div>
    <SButton label="Animate with createAnimator" @click="animateFactoryCard" />
  </SStack>

  <SStack v-else-if="example === 'DragToSnapPointsCard' || example === 'DragToSnapPointsCardVanilla'" direction="vertical" :gap="12" :width="360" max-width="100%">
    <SText type="supporting">Drag the card between the hand, table and discard pile. Let go to settle; use the buttons for the same positions without dragging.</SText>
    <div class="snap-stage">
      <div :ref="example === 'DragToSnapPointsCard' ? snapHookNode : snapFactoryNode" class="snap-card" role="img"
        :aria-label="`Queen of hearts, on the ${places[example === 'DragToSnapPointsCard' ? hookPlace : factoryPlace].toLowerCase()}`">Q♥</div>
    </div>
    <SStack direction="horizontal" :gap="8" wrap>
      <SButton v-for="(place, index) in places" :key="place" :label="place"
        :variant="index === (example === 'DragToSnapPointsCard' ? hookPlace : factoryPlace) ? 'primary' : 'secondary'"
        @click="example === 'DragToSnapPointsCard' ? hookSnap.settleTo(index) : factorySnap?.snapTo(snapPoints[index])" />
    </SStack>
    <SText class="sr-only" role="status">{{ example === 'DragToSnapPointsCard' ? `The card is on the ${places[hookPlace].toLowerCase()}.` : `The card is on the ${places[factoryPlace].toLowerCase()}.` }}</SText>
  </SStack>

  <SStack v-else-if="example === 'PanDraggableBox'" direction="horizontal" :gap="20" wrap justify="center">
    <SStack direction="vertical" :gap="8" align="center">
      <SText type="supporting">usePanGesture</SText>
      <div class="pan-stage"><div ref="hookPanNode" class="pan-box" :class="{ 'pan-box--held': hookPan.held }"
        :style="{ translate: `${hookPan.x}px ${hookPan.y}px` }">Follow the drag</div></div>
    </SStack>
    <SStack direction="vertical" :gap="8" align="center">
      <SText type="supporting">createPanGesture</SText>
      <div class="pan-stage"><div ref="factoryPanNode" class="pan-box" :class="{ 'pan-box--held': factoryPan.held }"
        :style="{ translate: `${factoryPan.x}px ${factoryPan.y}px` }">Follow the drag</div></div>
    </SStack>
  </SStack>

  <SStack v-else direction="vertical" :gap="12" :width="300" max-width="100%" align="center">
    <SText type="supporting">Flick the card to discard it. Dragging is one path; the buttons provide keyboard-accessible alternatives.</SText>
    <div class="card-stage"><div ref="playingCardNode" class="pan-playing-card" :class="`pan-playing-card--${playCardPose.motion}`"
      :style="{ translate: `${playCardPose.x}px ${playCardPose.y}px` }" role="img" :aria-label="playCard.name">{{ playCard.face }}</div></div>
    <SStack direction="horizontal" :gap="8">
      <SButton label="Discard left" variant="secondary" @click="discardPlayingCard(-1)" />
      <SButton label="Discard right" @click="discardPlayingCard(1)" />
    </SStack>
    <SText class="sr-only" role="status">{{ status }}</SText>
  </SStack>
</template>

<style scoped>
.motion-stage,.card-stage { min-height: 210px; display: grid; place-items: center; border-radius: var(--sy-radius-lg); background: var(--sy-control); overflow: hidden; }
.playing-card,.snap-card,.pan-playing-card { display: grid; place-items: center; background: var(--sy-surface); color: var(--sy-text); border: 1px solid var(--sy-border-strong); box-shadow: 0 6px 22px var(--sy-shadow); user-select: none; }
.playing-card { width: 112px; height: 156px; border-radius: var(--sy-radius-md); font-size: 40px; font-weight: 700; touch-action: none; cursor: grab; }
.snap-stage { height: 150px; display: flex; align-items: center; overflow: hidden; }
.snap-card { width: 96px; height: 136px; border-radius: var(--sy-radius-md); font-size: 34px; font-weight: 700; touch-action: none; cursor: grab; flex: none; }
.pan-stage { width: min(280px, 80vw); height: 180px; display: grid; place-items: center; overflow: hidden; border-radius: var(--sy-radius-lg); background: var(--sy-control); }
.pan-box { min-width: 128px; padding: 16px; text-align: center; touch-action: none; user-select: none; cursor: grab; }
.pan-box:not(.pan-box--held),.pan-playing-card--settle { transition: translate var(--sy-motion-duration, 240ms) cubic-bezier(.2,.8,.2,1); }
.pan-playing-card { width: 84px; height: 118px; border-radius: var(--sy-radius-md); font-size: 32px; font-weight: 700; cursor: grab; touch-action: none; }
.pan-playing-card--thrown { opacity: 0; transition: translate var(--sy-motion-exit, 125ms) ease, opacity var(--sy-motion-exit, 125ms) ease; }
.pan-playing-card--settle { translate: 0 0 !important; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .pan-playing-card--settle,.pan-playing-card--thrown { transition: none; } }
</style>
