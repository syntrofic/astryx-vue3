<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, type CSSProperties} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {SideNav, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import styles from './MotionLab.module.css';
import {useMotionLab} from './motionLabStore';

type Rig = 'tabs' | 'disclosure' | 'rail' | 'skeleton' | 'chips' | 'reorder' | 'check' | 'stat' | 'nav' | 'outline' | 'progress';
const props = withDefaults(defineProps<{
  rig: Rig; mode?: 'before' | 'after'; technique?: string; title?: string; intervalMs?: number;
}>(), {mode: 'before', intervalMs: 1700});
const {isLooping, replayNonce, scaledMs, rawToken, speed, reducedMotion} = useMotionLab();
const tabNames = ['Overview', 'Activity', 'Members', 'Settings', 'Billing'];
const railItems = ['Home', 'Projects', 'Components', 'Tokens', 'Settings'];
const navItems = ['Overview', 'Projects', 'Settings'];
const outlineItems = ['Overview', 'Where motion stands', 'Semantic tokens', 'The rubric', 'Library compatibility', 'Risks'];
const chipPool = ['design', 'motion', 'tokens', 'a11y', 'core', 'docs'];
const fillSteps = [12, 58, 34, 86];
const tab = ref(tabNames[0]!);
const open = ref(false);
const collapsed = ref(false);
const loaded = ref(false);
const chips = ref(chipPool.slice(0, 3));
const leaving = ref<string>();
const checked = ref(false);
const stat = ref(1247);
const items = ref([0, 1, 2, 3]);
const outline = ref(0);
const fill = ref(0);
const fineHover = ref<boolean>();
const markerStyle = ref<CSSProperties>({});
const tabStyle = ref<CSSProperties>({});
const tabs = useTemplateRef<HTMLElement>('tabs');
const markerHost = useTemplateRef<HTMLElement>('markerHost');
const rows = useTemplateRef<HTMLElement>('rows');
const disclosureInner = useTemplateRef<HTMLElement>('disclosureInner');
const disclosureHeight = ref('0px');
let animationFrame = 0;
let arrivalTimer = 0;
let leaveTimer = 0;
let resize: ResizeObserver | undefined;
let media: MediaQueryList | undefined;
const rowAnimations = new Set<Animation>();

function railIcon() {
  return h('svg', {viewBox: '0 0 16 16', 'aria-hidden': true}, [
    h('rect', {x: 2, y: 2, width: 12, height: 12, rx: 3, fill: 'currentColor'}),
  ]);
}

function measure() {
  if (tabs.value && props.mode === 'after') {
    const root = tabs.value.getBoundingClientRect();
    const selected = tabs.value.querySelector<HTMLElement>('.astryx-tab-indicator[data-selected="selected"]');
    if (selected) {
      const rect = selected.getBoundingClientRect();
      tabStyle.value = {transform: `translate3d(${rect.left - root.left}px, ${rect.top - root.top}px, 0) scaleX(${rect.width})`};
    }
  }
  if (markerHost.value) {
    const root = markerHost.value.getBoundingClientRect();
    const active = markerHost.value.querySelector<HTMLElement>('[data-active="true"]');
    if (active) {
      const rect = active.getBoundingClientRect();
      const y = rect.top - root.top;
      markerStyle.value = props.mode === 'before' ? {top: `${y}px`, height: `${rect.height}px`}
        : {transform: `translateY(${y}px) scaleY(${rect.height})`};
    }
  }
  if (disclosureInner.value) disclosureHeight.value = open.value ? `${disclosureInner.value.scrollHeight}px` : '0px';
}
watch([tab, open, outline], measure, {flush: 'post'});

function removeChip(label: string) {
  if (props.mode === 'before') {
    chips.value = chips.value.filter(chip => chip !== label);
    return;
  }
  if (leaving.value) chips.value = chips.value.filter(chip => chip !== leaving.value);
  leaving.value = label;
  window.clearTimeout(leaveTimer);
  leaveTimer = window.setTimeout(() => {
    chips.value = chips.value.filter(chip => chip !== label);
    leaving.value = undefined;
  }, scaledMs('--duration-exit') + 30);
}

function countTo(target: number) {
  window.cancelAnimationFrame(animationFrame);
  const duration = scaledMs('--duration-reveal');
  if (props.mode === 'before' || duration <= 0) {
    stat.value = target;
    return;
  }
  const from = stat.value;
  const start = performance.now();
  function step(now: number) {
    const k = Math.min(1, (now - start) / duration);
    stat.value = Math.round(from + (target - from) * (1 - (1 - k) ** 3));
    if (k < 1) animationFrame = requestAnimationFrame(step);
  }
  animationFrame = requestAnimationFrame(step);
}

async function shuffle() {
  const host = rows.value;
  const before = new Map<Element, DOMRect>();
  if (host && props.mode === 'after') {
    for (const child of host.children) before.set(child, child.getBoundingClientRect());
  }
  items.value = [...items.value].sort(() => Math.random() - 0.5);
  if (!host || props.mode !== 'after') return;
  await nextTick();
  if (rows.value !== host) return;
  for (const animation of rowAnimations) animation.cancel();
  rowAnimations.clear();
  for (const child of host.children) {
    const first = before.get(child);
    if (!first) continue;
    const dy = first.top - child.getBoundingClientRect().top;
    if (!dy) continue;
    const animation = child.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {
      duration: scaledMs('--duration-reveal'), easing: rawToken('--ease-move'),
    });
    rowAnimations.add(animation);
    animation.onfinish = () => rowAnimations.delete(animation);
  }
}

function run() {
  switch (props.rig) {
    case 'tabs': tab.value = tabNames[(tabNames.indexOf(tab.value) + 1) % tabNames.length]!; break;
    case 'disclosure': open.value = !open.value; break;
    case 'rail': collapsed.value = !collapsed.value; break;
    case 'skeleton':
      window.clearTimeout(arrivalTimer);
      loaded.value = false;
      arrivalTimer = window.setTimeout(() => {loaded.value = true;}, 1400);
      break;
    case 'chips': {
      const next = chipPool.find(chip => !chips.value.includes(chip));
      if (chips.value.length >= 5) chips.value = chipPool.slice(0, 3);
      else if (next) chips.value = [...chips.value, next];
      break;
    }
    case 'reorder': void shuffle(); break;
    case 'check': checked.value = !checked.value; break;
    case 'stat': countTo(Math.floor(200 + Math.random() * 9000)); break;
    case 'outline': outline.value = (outline.value + 1) % outlineItems.length; break;
    case 'progress': fill.value = (fill.value + 1) % fillSteps.length; break;
  }
}

const periods: Partial<Record<Rig, number>> = {
  tabs: 2000, disclosure: 2600, rail: 2800, skeleton: 3600, chips: 1800,
  reorder: 2600, check: 2000, stat: 2600, progress: 1600,
};
const updateHover = () => { fineHover.value = media?.matches; };
onMounted(() => {
  measure();
  if (tabs.value || markerHost.value) {
    resize = new ResizeObserver(measure);
    const host = tabs.value ?? markerHost.value;
    if (host) {
      resize.observe(host);
      const items = host.querySelectorAll(props.rig === 'tabs' ? '.astryx-tab' : 'button');
      for (const item of items) resize.observe(item);
    }
  }
  if (props.rig === 'nav') {
    media = window.matchMedia('(hover: hover) and (pointer: fine)');
    media.addEventListener('change', updateHover);
    updateHover();
    return;
  }
  watch([isLooping, replayNonce, () => props.intervalMs], (_, __, onCleanup) => {
    run();
    if (!isLooping.value) return;
    const period = props.rig === 'outline' ? props.intervalMs : periods[props.rig] ?? 2600;
    const timer = window.setInterval(run, period);
    onCleanup(() => window.clearInterval(timer));
  }, {immediate: true});
});
onBeforeUnmount(() => {
  resize?.disconnect();
  media?.removeEventListener('change', updateHover);
  window.clearTimeout(arrivalTimer);
  window.clearTimeout(leaveTimer);
  window.cancelAnimationFrame(animationFrame);
  for (const animation of rowAnimations) animation.cancel();
});

const notes = {
  tabs: ['Core’s TabList. Each tab draws its own indicator and they cross-fade on opacity, so nothing travels and the eye has to re-find the selection after every change.',
    'One indicator for the strip, moved with transform on --ease-move. Compositor-only, and the eye can follow it. Jump between distant tabs to judge the duration — a bar crossing five tabs feels different from one crossing two.'],
  rail: ['Today: the real SideNav snaps between its widths, so the page beside it jumps.',
    'The rail’s width animates on the lab’s collapse-and-expand duration and decelerating curve. The content is AppShell’s flex sibling, so its edge follows the rail in the same frame, and the page is anchored to that edge, so it moves with the rail instead of half as far. Reduce Motion snaps.'],
  skeleton: ['Content hard-swaps the instant it arrives, at a moment the user cannot predict.',
    'Skeleton fades out while content fades in, overlapping just enough that the box is never empty.'],
  chips: ['Chips appear and disappear on a frame. The canonical scale-in case, unanimated.',
    'Scale-in with opacity; removal accelerates away and the neighbours close the gap.'],
  reorder: ['Reorder is instant, so the user has to re-read the list to find out what changed.',
    'FLIP: measure, move, invert, play. Rows travel on --ease-move, so a change the user did not initiate stays followable.'],
  stat: ['The number replaces itself, so a change of 4 and a change of 4,000 look identical.',
    'Counts to the new value. Needs a delta threshold so a jump from 12 to 1,300,000 does not spin for a second.'],
  nav: ['Today: the tint snaps on at once wherever the device hovers.',
    "The theme's state token (--duration-fast on --ease-standard), only on a fine pointer that hovers."],
  outline: ['Animates top and height, so every frame runs layout, paint and composite for the whole list.',
    'Animates transform only, using scaleY on a 1px marker. Compositor-only, so the list never re-lays-out.'],
  progress: ['Width is a layout property: every frame of every tick re-lays out the bar. A fast upload ticks often enough to behave like a layout loop.',
    'The same fill on transform: scaleX, so it runs on the compositor. The cost shows at the ends: the rounded caps squash at small values, which is why this needs an exception or a different structure before it ships.'],
  disclosure: ['', ''],
  check: ['', ''],
};
const disclosureNotes: Record<string, string> = {
  grid: 'No measurement needed, and it survives content changing mid-transition. Cannot be used on a table row, which is why this may not be the single winner.',
  height: 'Needs a scrollHeight measurement on every open, so streaming content fights it. Works anywhere, including a table row.',
  offset: 'Height plus a delayed content fade. The newest component uses this, and it is the only one that does.',
};
</script>

<template>
  <VStack :gap="rig === 'nav' ? 1 : 2" style="width: 100%">
    <div v-if="rig === 'tabs'" ref="tabs" class="motion-coverage-tabs" :data-after="mode === 'after'" @scroll.capture="measure">
      <TabList :value="tab" :on-change="value => tab = value">
        <Tab v-for="label in tabNames" :key="label" :label="label" :value="label" />
      </TabList>
      <span v-if="mode === 'after'" aria-hidden="true" class="motion-coverage-tabs__marker" :style="tabStyle" />
    </div>

    <template v-else-if="rig === 'disclosure'">
      <button type="button" class="motion-coverage-disclosure-button" :aria-expanded="open" @click="open = !open">
        <HStack :gap="1.5" v-align="center">
          <span :class="[styles.chevron, open && styles.chevronOpen]"><Text color="secondary">›</Text></span>
          <Text weight="semibold">{{ title }}</Text>
        </HStack>
      </button>
      <div :class="technique === 'grid' ? styles.gridBody : styles.heightBody" :data-open="open"
        :style="technique === 'grid' ? undefined : {height: disclosureHeight}" :inert="!open">
        <div ref="disclosureInner" :style="technique === 'grid' ? undefined : {paddingBlockStart: '6px'}">
          <div :class="technique === 'offset' ? styles.offsetFade : undefined" :data-open="open"
            :style="technique === 'grid' ? {paddingBlockStart: '6px'} : undefined">
            <VStack :gap="1">
              <Text type="supporting" color="secondary">Astryx ships nine duration tokens and one easing token.</Text>
              <Text type="supporting" color="secondary">Nine surfaces disclose content, using three different techniques.</Text>
            </VStack>
          </div>
        </div>
      </div>
      <Text type="supporting" color="secondary" class="motion-coverage-hint">{{ disclosureNotes[technique ?? ''] }}</Text>
    </template>

    <div v-else-if="rig === 'rail'" inert class="motion-coverage-shell">
      <AppShell height="fill" style="height: 100%">
        <template #sideNav>
          <SideNav :collapsible="{isCollapsed: collapsed, onCollapsedChange: value => collapsed = value}"
            :class="{'motion-coverage-rail': mode === 'after'}">
            <SideNavSection title="Pages" is-header-hidden>
              <SideNavItem v-for="(label, i) in railItems" :key="label" :label="label" :icon="railIcon()" :is-selected="i === 1" />
            </SideNavSection>
          </SideNav>
        </template>
        <VStack :gap="1" class="motion-coverage-shell__page" :data-anchored="mode === 'after'">
          <Text weight="semibold">Projects</Text>
          <Text type="supporting" color="secondary">The page beside the rail.</Text>
        </VStack>
      </AppShell>
    </div>

    <div v-else-if="rig === 'skeleton'" :data-loaded="loaded" :class="[styles.swap, mode === 'before' && styles.swapHard]">
      <div :class="styles.swapContent">
        <VStack :gap="1">
          <Text weight="semibold">Astryx Motion</Text>
          <Text type="supporting" color="secondary">48 of 104 core components animate something.</Text>
          <Text type="supporting" color="secondary">Audited against core@0.5.0.</Text>
        </VStack>
      </div>
      <div :class="styles.swapSkeleton"><VStack :gap="1.5">
        <Skeleton v-for="width in ['70%', '90%', '55%']" :key="width" :width="width" :height="12" />
      </VStack></div>
    </div>

    <HStack v-else-if="rig === 'chips'" :gap="1.5" wrap="wrap" style="min-height: 62px">
      <span v-for="label in chips" :key="label" :class="mode === 'after' ? (leaving === label ? styles.leave : styles.enter) : undefined">
        <Token :label="label" :on-remove="() => removeChip(label)" />
      </span>
    </HStack>

    <div v-else-if="rig === 'reorder'" ref="rows" class="motion-coverage-reorder">
      <span v-for="value in items" :key="value" class="motion-coverage-reorder__row">
        <span class="motion-coverage-reorder__swatch" :style="{backgroundColor: `hsl(${200 + value * 34} 55% 55%)`}" />
        <Text type="supporting">Item {{ value + 1 }}</Text>
      </span>
    </div>

    <HStack v-else-if="rig === 'check'" :gap="2" v-align="center">
      <template v-if="technique === 'hard'">
        <CheckboxInput label="Real CheckboxInput" is-label-hidden :value="checked" :on-change="value => checked = value" />
        <Text type="supporting" color="secondary">Real CheckboxInput — the tick appears instantly</Text>
      </template>
      <template v-else>
        <button type="button" :aria-label="technique === 'draw' ? 'Draw tick' : 'Scale tick'" :aria-pressed="checked" :data-checked="checked"
          :class="['motion-coverage-check', technique === 'draw' ? styles.checkDraw : styles.checkScale]" @click="checked = !checked">
          <svg viewBox="0 0 16 16" :width="12" :height="12" aria-hidden="true">
            <path d="M3 8.5l3.2 3.2L13 4.8" :class="styles.checkTick" />
          </svg>
        </button>
        <Text type="supporting" color="secondary">{{ technique === 'draw' ? 'Draws along its path' : 'Scales in' }}</Text>
      </template>
    </HStack>

    <span v-else-if="rig === 'stat'" class="motion-coverage-stat">{{ stat.toLocaleString() }}</span>

    <template v-else-if="rig === 'nav'">
      <div v-for="label in navItems" :key="label" :class="mode === 'after' ? styles.navTintFine : styles.navTint"
        :style="{
          '--tint-duration': mode === 'before' || reducedMotion === 'delete' ? '0ms' : `calc(var(--duration-fast) * ${speed})`,
          '--tint-ease': 'var(--ease-standard-today)',
        }"><Text type="supporting">{{ label }}</Text></div>
    </template>

    <div v-else-if="rig === 'outline'" ref="markerHost" class="motion-coverage-outline">
      <span :class="[styles.marker, mode === 'before' ? styles.markerLayout : styles.markerComposited]" :style="markerStyle" />
      <button v-for="(label, index) in outlineItems" :key="label" type="button" :data-active="outline === index"
        @click="outline = index"><Text type="supporting">{{ label }}</Text></button>
    </div>

    <template v-else-if="rig === 'progress'">
      <ProgressBar v-if="mode === 'before'" label="Uploading" :value="fillSteps[fill] ?? 0" has-value-label />
      <div v-else class="astryx-progress-bar" data-variant="accent">
        <VStack :gap="1">
          <HStack :gap="2" justify="between">
            <Text>Uploading</Text><Text color="secondary">{{ fillSteps[fill] }}%</Text>
          </HStack>
          <div :class="['astryx-progress-bar-track', styles.fillTrack]" role="progressbar" aria-label="Uploading"
            :aria-valuemin="0" :aria-valuemax="100" :aria-valuenow="fillSteps[fill]">
            <div :class="['astryx-progress-bar-fill', styles.fillScale]" data-variant="accent"
              :style="{transform: `scaleX(${(fillSteps[fill] ?? 0) / 100})`}" />
          </div>
        </VStack>
      </div>
    </template>

    <Text v-if="notes[rig][0]" type="supporting" color="secondary" class="motion-coverage-hint">{{ notes[rig][mode === 'before' ? 0 : 1] }}</Text>
    <Text v-if="rig === 'nav' && mode === 'after' && fineHover != null" type="supporting" color="secondary" class="motion-coverage-hint">
      {{ fineHover ? 'This device hovers with a fine pointer: the tint is on.' : 'This device has no fine hover: a tap leaves no tint.' }}
    </Text>
  </VStack>
</template>

<style scoped>
.motion-coverage-tabs { position: relative; min-width: 0; overflow: hidden; }
.motion-coverage-tabs[data-after='true'] :deep(.astryx-tab-indicator) { opacity: 0; }
.motion-coverage-tabs__marker {
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 2px;
  transform-origin: left top;
  border-radius: var(--radius-full);
  background: var(--color-accent);
  pointer-events: none;
  transition: transform calc(var(--lab-duration-reveal) * var(--lab-translate, 1)) var(--ease-move);
}
.motion-coverage-tabs__marker:not([style]) { visibility: hidden; }
.motion-coverage-disclosure-button { all: unset; cursor: pointer; width: 100%; }
.motion-coverage-shell { border: 1px solid var(--color-border); border-radius: var(--radius-md, 9px); overflow: hidden; height: 240px; }
.motion-coverage-shell__page { max-width: 160px; margin-inline: auto; padding: 14px; }
.motion-coverage-shell__page[data-anchored='true'] { margin-inline: 0 auto; }
.motion-coverage-rail { transition: width calc(var(--lab-duration-reveal) * var(--lab-translate, 1)) var(--ease-entry); }
.motion-coverage-outline { position: relative; padding-inline-start: 12px; width: 100%; }
.motion-coverage-outline button { display: block; width: 100%; text-align: start; padding: 5px 0 5px 14px; cursor: pointer; color: var(--color-text-secondary); }
.motion-coverage-outline button[data-active='true'] { color: var(--color-text-primary); }
.motion-coverage-reorder { display: flex; flex-direction: column; gap: 6px; }
.motion-coverage-reorder__row { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border: 1px solid var(--color-border); border-radius: var(--radius-sm, 7px); background: var(--color-background-surface); }
.motion-coverage-reorder__swatch { width: 16px; height: 16px; border-radius: 4px; flex-shrink: 0; }
.motion-coverage-check {
  width: 20px; height: 20px; border-radius: var(--radius-sm, 5px); border: 1.5px solid var(--color-border);
  display: grid; place-items: center; cursor: pointer;
  transition: background-color var(--lab-duration-state) var(--ease-state), border-color var(--lab-duration-state) var(--ease-state);
}
.motion-coverage-check[data-checked='true'] { background-color: var(--color-brand); border-color: var(--color-brand); }
.motion-coverage-stat { font-size: 30px; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.motion-coverage-hint { max-width: 52ch; }
@media (prefers-reduced-motion: reduce) {
  .motion-coverage-rail,
  .motion-coverage-tabs__marker { transition-duration: 0s; }
}
</style>
