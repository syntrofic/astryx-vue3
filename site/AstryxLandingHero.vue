<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, onMounted, ref, useTemplateRef, watch, watchPostEffect } from 'vue'
import {
  SAvatar, SBadge, SBrandTheme, SButton, SCard, SHeading, SPagination, SProgressBar, SStack, SText,
  createBrandTheme, createPanGesture, createStandardBrandTheme, useMediaQuery, useReducedMotion, useTheme,
} from '../src'
import { isEnglish, siteText as t } from './locale'

const themes = [
  { id: 'neutral', label: 'Astryx', product: 'Minimalist watch', description: 'Clean design, everyday durability.',
    feature: 'Wireless headphones', mini: 'Canvas backpack', detail: 'Water-resistant.', miniImage: 'backpack', points: 7, total: 8,
    colors: ['background-yellow', 'background-yellow', 'background-pink'] },
  { id: 'matcha', label: 'Matcha', product: 'Matcha', description: 'Stone-ground ceremonial matcha over cold milk.',
    feature: 'Strawberry matcha', mini: 'Ube matcha', detail: 'Ube and cream matcha.', miniImage: 'tumbler', points: 7, total: 8,
    colors: ['background-green', 'background-cyan', 'background-yellow'] },
  { id: 'butter', label: 'Butter', product: 'Butter croissant', description: 'Flaky, laminated layers baked golden each morning.',
    feature: 'Belgian waffle', mini: 'Pancakes', detail: 'Stacked tall with melting butter.', featureImage: 'backpack', miniImage: 'headphones', points: 5, total: 9,
    colors: ['background-yellow', 'background-yellow', 'background-orange'] },
  { id: 'gothic', label: 'Gothic', product: 'Sea holly', description: 'A single preserved thistle stem with a steely bloom.',
    feature: 'Garden rose', mini: 'Ranunculus', detail: 'Layered petals in a soft mauve.', miniImage: 'backpack', points: 7, total: 8,
    colors: ['border-purple', 'border-blue', 'border-teal'] },
  { id: 'y2k', label: 'Y2K', product: 'Phone', description: 'Iridescent clamshell with a rainbow screen.',
    feature: 'Glow star set', mini: 'Butterfly', detail: 'Sparkly stick-on in pastel chrome.', miniImage: 'backpack', points: 6, total: 8,
    colors: ['background-pink', 'background-purple', 'background-blue'] },
] as const
const options = themes.map(slide => ({ ...slide, theme: slide.id === 'neutral'
  ? createBrandTheme('astryx', 'Astryx', 'neutral')
  : createStandardBrandTheme(slide.id) }))
const page = ref(1)
const active = computed(() => options[page.value - 1] ?? options[0])
const root = useTemplateRef<HTMLElement>('root')
const reducedMotion = useReducedMotion(root)
const narrow = useMediaQuery('(max-width: 1023px)')
const ambient = useTheme().mode
const mode = computed(() => active.value.id === 'gothic' ? 'dark' : ambient.value)
const inView = ref(false)
const foreground = ref(false)
const hovering = ref(false)
const focused = ref(false)
const playing = ref(true)
const autoplay = computed(() => inView.value && foreground.value && !hovering.value && !focused.value
  && playing.value && !reducedMotion.value && !narrow.value)
const palette = computed(() => Object.fromEntries(active.value.colors.map((token, index) => [
  '--landing-aurora-' + (index + 1), 'var(--sy-astryx-color-' + token + ')',
])))
const marketing = computed(() => active.value.id === 'neutral')
const base = isEnglish ? '/en' : ''
const assets = '/astryx-assets/hero/'
const image = (kind: string) => assets + active.value.id + '-' + kind + '.webp'
const featureImage = computed(() => 'featureImage' in active.value ? active.value.featureImage : 'headphones')
const pageLabel = (value: number) => t('查看 ' + options[value - 1]?.label + ' 主题', 'View ' + options[value - 1]?.label + ' theme')

function advance(offset = 1) {
  page.value = (page.value - 1 + offset + options.length) % options.length + 1
}
watch([autoplay, page], ([enabled], _, cleanup) => {
  if (!enabled) return
  const timer = setTimeout(() => advance(), 4500)
  cleanup(() => clearTimeout(timer))
}, { flush: 'post' })
watch(root, (node, _, cleanup) => {
  if (!node) return
  const stop = createPanGesture(node, {
    axis: 'horizontal', threshold: 12,
    shouldStart: event => event.pointerType === 'touch' && event.target instanceof Element
      && !event.target.closest('button, a, input, textarea, select'),
    onEnd({ x }, _, cancelled) {
      if (cancelled || Math.abs(x) < 45) return
      advance((x < 0 ? 1 : -1) * (node.matches(':dir(rtl)') ? -1 : 1))
    },
  })
  const measure = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(([entry]) => { inView.value = Boolean(entry?.isIntersecting) }, { threshold: .15 })
    : undefined
  if (measure) measure.observe(node)
  else inView.value = true
  cleanup(() => { stop(); measure?.disconnect(); inView.value = false })
})
watchPostEffect(cleanup => {
  if (!root.value || !inView.value) return
  const header = root.value.ownerDocument.querySelector<HTMLElement>('[data-landing-header]')
  const stage = root.value.querySelector<HTMLElement>('.landing-stage')
  if (!header || !stage) return
  const background = getComputedStyle(stage).backgroundColor
  const home = root.value.closest<HTMLElement>('.site-home-hero-scope')
  header.dataset.heroMode = mode.value
  header.style.setProperty('--hero-header-background', background)
  home?.style.setProperty('--home-hero-background', background)
  cleanup(() => {
    delete header.dataset.heroMode
    header.style.removeProperty('--hero-header-background')
    home?.style.removeProperty('--home-hero-background')
  })
  // The hero can change palettes without replacing the stage element.
  void active.value.id
})
onMounted(() => { foreground.value = !document.hidden })
watch(root, (node, _, cleanup) => {
  if (!node) return
  const update = () => { foreground.value = !node.ownerDocument.hidden }
  node.ownerDocument.addEventListener('visibilitychange', update)
  cleanup(() => node.ownerDocument.removeEventListener('visibilitychange', update))
})
</script>

<template>
  <div ref="root" class="landing-reel" @pointerenter="hovering = true" @pointerleave="hovering = false"
    @focusin="focused = true" @focusout="focused = !!root?.contains($event.relatedTarget as Node | null)">
    <SBrandTheme :theme="active.theme" :mode="mode">
      <section class="landing-stage" :class="{ 'astryx-reel-marketing': marketing }" :style="palette" aria-labelledby="home-title">
        <div class="landing-copy">
          <div class="landing-wordmark" role="img" aria-label="Astryx"></div>
          <SHeading id="home-title" class="landing-headline" :level="1" type="display-1" align="center">
            {{ t('一套开放源代码设计系统，', "An open source design system that's") }}
            <strong>{{ t('可全面定制，适配智能体开发', 'fully customizable and agent ready') }}</strong>
          </SHeading>
          <div class="landing-actions">
            <SButton :label="t('快速开始', 'Get started')" :href="base + '/docs/quick-start/'" variant="primary" size="lg" />
            <SButton :label="t('浏览组件', 'Browse components')" :href="base + '/docs/vue/components/'" variant="secondary" size="lg" />
          </div>
          <SText class="landing-attribution" type="body" color="secondary">{{ t('测试版 · 基于 Vue 3 与 NativeScript-Vue', 'Currently in Beta · Built on Vue 3 and NativeScript-Vue') }}</SText>
        </div>
        <div class="landing-cards" aria-hidden="true" inert>
          <Transition name="landing-slide" mode="out-in">
            <div :key="active.id" class="landing-collage">
              <SCard class="landing-product" :padding="16" elevation="high">
                <SStack gap="var(--sy-astryx-spacing-2)">
                  <SHeading :level="2">{{ active.product }}</SHeading>
                  <SText type="body" color="secondary">{{ active.description }}</SText>
                  <img :src="image('watch')" alt="" width="240" height="240" fetchpriority="low">
                </SStack>
                <SCard class="landing-composer landing-composer-overlap" :padding="16" elevation="high">
                  <SText type="body" color="secondary">How can I help?</SText>
                  <SStack direction="horizontal" h-align="between">
                    <SButton label="Add attachment" variant="secondary" icon="plus" icon-only />
                    <SButton label="Send" icon="template:arrow-up" variant="primary" icon-only />
                  </SStack>
                </SCard>
              </SCard>
              <SCard class="landing-reward" :padding="0" elevation="high">
                <img :src="image(featureImage)" alt="" width="240" height="240" fetchpriority="low">
                <SStack class="landing-reward-body" gap="var(--sy-astryx-spacing-2)">
                  <SStack direction="horizontal" h-align="between"><SText type="label">Points</SText>
                    <SText type="supporting" color="secondary">{{ active.points }}/{{ active.total }}</SText></SStack>
                  <SProgressBar label="Points" :value="active.points" :max="active.total" :show-value="false" />
                  <SStack direction="horizontal" v-align="center" gap="var(--sy-astryx-spacing-2)">
                    <SAvatar :src="assets + 'avatar-ami-pena.webp'" name="Ami Pena" size="sm" :tooltip="false" />
                    <SText type="supporting" color="secondary">Ami Pena</SText>
                  </SStack>
                </SStack>
              </SCard>
              <div class="landing-side">
                <SCard class="landing-mini" padding="var(--sy-astryx-spacing-3)" elevation="high">
                  <SStack gap="var(--sy-astryx-spacing-3)">
                    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
                      <img :src="image(active.miniImage)" alt="" width="48" height="48" fetchpriority="low">
                      <SStack><SText type="label">{{ active.mini }}</SText><SText type="supporting" color="secondary">{{ active.detail }}</SText></SStack>
                    </SStack>
                    <SButton label="Add to cart" variant="secondary" size="md" width="fill" />
                  </SStack>
                </SCard>
                <SCard class="landing-composer landing-composer-stack" :padding="16" elevation="high">
                  <SText type="body" color="secondary">How can I help?</SText>
                  <SStack direction="horizontal" h-align="between">
                    <SButton label="Add attachment" variant="secondary" icon="plus" icon-only />
                    <SButton label="Send" icon="template:arrow-up" variant="primary" icon-only />
                  </SStack>
                </SCard>
                <div class="landing-pills">
                  <SBadge class="landing-offer" label="Limited time" tone="green" />
                  <SBadge class="landing-shipping" label="Free shipping" tone="neutral" />
                </div>
              </div>
            </div>
          </Transition>
        </div>
        <div class="landing-pages">
          <SPagination v-model="page" :total="options.length" :label="t('首页主题', 'Homepage themes')" :page-label="pageLabel" variant="dots" />
          <SButton v-if="!reducedMotion" :label="playing ? t('暂停轮播', 'Pause slides') : t('播放轮播', 'Play slides')"
            :icon="playing ? 'template:pause' : 'template:play'" variant="ghost" size="sm" icon-only @click="playing = !playing" />
        </div>
      </section>
    </SBrandTheme>
  </div>
</template>

<style scoped>
.landing-reel { position: absolute; inset: 0; z-index: 0; touch-action: pan-y pinch-zoom; pointer-events: none; }
.landing-reel :deep(a), .landing-reel :deep(button) { pointer-events: auto; }
.landing-stage {
  position: sticky;
  top: var(--appshell-header-height, 48px);
  isolation: isolate;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: calc(760px - var(--appshell-header-height, 48px));
  overflow: visible;
  padding: 0 var(--sy-astryx-spacing-6) var(--sy-astryx-spacing-12);
  background: var(--sy-astryx-color-background-body);
}
.landing-reel :deep([data-sy-scope-id]) { display: contents; }
.landing-stage::before {
  position: absolute;
  z-index: 0;
  inset: 0 0 auto;
  margin-inline: auto;
  width: min(1200px, 100%);
  height: 1050px;
  content: '';
  pointer-events: none;
  opacity: .7;
  filter: blur(60px);
  background: radial-gradient(circle 220px at 5% 75%, var(--landing-aurora-1) 90%, transparent),
    radial-gradient(circle 200px at 72% 85%, var(--landing-aurora-2) 90%, transparent),
    radial-gradient(circle 260px at 92% 65%, var(--landing-aurora-3) 90%, transparent);
}
.landing-copy { position: relative; z-index: 2; display: grid; gap: var(--sy-astryx-spacing-6); justify-items: center; text-align: center; margin-inline: auto; max-width: 800px; pointer-events: auto; }
.landing-copy .landing-headline { font: 400 var(--sy-display-1-size) / 1.22 var(--site-font); text-align: center; text-wrap: balance; }
.landing-copy strong { font-weight: 600; }
.landing-wordmark { width: min(520px, 70%); aspect-ratio: 1060 / 200; background: var(--sy-accent-text); mask: url('/astryx-assets/wordmark.svg') center / contain no-repeat; }
.astryx-reel-marketing .landing-wordmark { background: var(--astryx-brand-blue); }
.landing-actions { display: grid; width: min(100%, 420px); grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sy-astryx-spacing-3); }
.landing-actions :deep(.sy-button) { border-radius: 999px; }
.landing-actions :deep(.sy-button[data-variant='primary']) { background-color: var(--astryx-docsite-accent); color: var(--sy-astryx-color-on-accent); }
.landing-actions :deep(.sy-button[data-variant='secondary']) { background-color: var(--astryx-docsite-neutral); color: var(--sy-text); }
.landing-attribution { margin-block-start: 0; }
.landing-cards { position: absolute; z-index: 1; inset: 0; pointer-events: none; }
.landing-collage { position: relative; height: 100%; width: min(1200px, 100%); margin-inline: auto; }
.landing-collage img { display: block; width: 100%; height: auto; object-fit: cover; }
.landing-product, .landing-reward { position: absolute; overflow: hidden; }
.landing-product, .landing-reward, .landing-mini, .landing-composer { border: 0; box-shadow: var(--sy-astryx-shadow-high); }
.landing-product { inset-block-start: 340px; inset-inline-start: -8%; width: 312px; overflow: visible; }
.landing-product, .landing-reward, .landing-mini, .landing-offer, .landing-shipping { transform: scale(.85); transform-origin: top left; }
.landing-product img { border-radius: var(--sy-astryx-radius-container); aspect-ratio: 1; margin-block-start: 16px; }
.landing-reward { inset-block-start: 380px; inset-inline-start: 88%; width: 304px; }
.landing-reward img:not(.sy-avatar img) { aspect-ratio: 1; }
.landing-reward-body { padding: var(--sy-astryx-spacing-4); }
.landing-side, .landing-pills { display: contents; }
.landing-mini { position: absolute; inset-block-start: 480px; inset-inline-start: 80%; width: 248px; }
.landing-mini img { width: 48px; height: 48px; flex: none; border-radius: var(--sy-radius-md); }
.landing-composer { position: absolute; inset-block-start: 560px; inset-inline-start: 0; width: 274px; }
.landing-composer-overlap { inset-block-start: auto; inset-block-end: var(--sy-astryx-spacing-5); inset-inline-start: 5%; width: auto; right: calc(-1 * var(--sy-astryx-spacing-12)); transform: translateX(var(--sy-astryx-spacing-12)); z-index: 1; }
.landing-composer-stack { display: none; }
.landing-composer :deep(.sy-card__body) { display: grid; gap: 8px; }
.landing-composer :deep(.sy-button) { border-radius: 999px; }
.landing-offer { position: absolute; inset-block-start: 304px; inset-inline-start: -11%; }
.landing-shipping { position: absolute; inset-block-start: 326px; inset-inline-start: 104%; }
.landing-pages { display: flex; align-items: center; gap: 4px; justify-content: center; z-index: 2; position: absolute; inset: auto 0 var(--sy-astryx-spacing-8); pointer-events: auto; }
.landing-slide-enter-active, .landing-slide-leave-active { transition: opacity var(--sy-duration) var(--sy-ease-settle); }
.landing-slide-enter-from, .landing-slide-leave-to { opacity: 0; }
@media (max-width: 1023px) {
  .landing-reel { position: relative; inset: auto; z-index: auto; pointer-events: auto; }
  .landing-stage { position: relative; top: auto; display: grid; gap: 40px; height: auto; min-block-size: 0; padding: calc(var(--sy-astryx-spacing-12) + var(--sy-astryx-spacing-8)) 16px var(--sy-astryx-spacing-12); overflow: hidden; }
  .landing-stage::before { position: absolute; z-index: 0; }
  .landing-copy .landing-headline { font-size: var(--sy-astryx-font-size-3xl); }
  .landing-wordmark { width: min(440px, 70%); }
  .landing-cards { position: relative; z-index: 1; }
  .landing-collage { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-areas: 'product reward side'; gap: 16px; max-width: 1200px; align-items: stretch; height: 420px; padding-inline: 24px; box-sizing: border-box; zoom: .9; }
  .landing-product { grid-area: product; }
  .landing-reward { grid-area: reward; }
  .landing-side { grid-area: side; }
  .landing-product, .landing-reward, .landing-mini, .landing-composer, .landing-offer, .landing-shipping { position: static; width: auto; transform: none; }
  .landing-product, .landing-reward { display: flex; min-width: 0; min-height: 0; height: 100%; }
  .landing-product { flex-direction: column; }
  .landing-product :deep(.sy-card__body) { display: flex; flex: 1; min-height: 0; }
  .landing-product :deep(.sy-card__body > .sy-stack) { height: 100%; }
  .landing-product :deep(.sy-card__body > .sy-stack > img) { flex: 1 1 0; min-height: 0; object-fit: cover; }
  .landing-reward { flex-direction: column; }
  .landing-reward > img { flex: 1 1 0; min-height: 0; height: 100%; object-fit: cover; }
  .landing-composer-overlap { display: none; }
  .landing-composer-stack { display: block; }
  .landing-side { display: flex; flex-direction: column; justify-content: space-between; gap: 16px; min-width: 0; }
  .landing-pages { position: static; }
}
@media (max-width: 767px) {
  .landing-stage { gap: 40px; }
  .landing-copy .landing-headline { font-size: var(--sy-astryx-font-size-3xl); }
  .landing-wordmark { width: min(360px, 70%); }
  .landing-collage { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-areas: 'product reward' 'side side'; grid-template-rows: minmax(0, 1fr) auto; height: 665px; max-width: 520px; zoom: .8; }
  .landing-side { grid-column: 1 / -1; }
  .landing-pills { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }
  .landing-actions :deep(.sy-button) { min-inline-size: 0; padding-inline: 8px; }
}
@media (min-width: 768px) and (max-width: 1023px) {
  .landing-stage { gap: var(--hero-gap); padding-block-start: calc(var(--sy-astryx-spacing-12) + var(--hero-gap)); }
  .landing-copy .landing-headline { font-size: var(--sy-astryx-font-size-4xl); }
}
@media (prefers-reduced-motion: reduce) {
  .landing-slide-enter-active, .landing-slide-leave-active { transition: none; }
}
</style>
