<script setup lang="ts" generic="T">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {getTestId} from '../internal/testId';
import {computed, defineComponent, Fragment, h, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, useTemplateRef, watch, type PropType, type VNode, type VNodeChild} from 'vue';
import {focusOutlineProps, Icon, themeProps, useTranslator} from '@syntrofic/core';
import {isHTMLElement} from '@syntrofic/core/composables';
import {animatorFor, focusForLastInput, isCoarsePointer, isFocusLost, isRtlElement, resolveMotion, solveSpring, toSpring, useInteractionModalityTracking, useTouchPresentation, type AnimateOptions, type MotionHandle} from '@syntrofic/core/internal/touch';
import NavigationBarTitle from './NavigationBarTitle.vue';
import NavigationViewport from './NavigationViewport.vue';
import {navigationStackKey} from './navigationContext';
import {useBackSwipes} from './NavigationStackTouch';
import {navigation, springs} from './navigationMotion';
import {programmaticVelocity, progressFromScreen} from './navigationTransition';
import {createNavigationPresentation} from './navigationPresentation';
import type {NavigationScreenProps, NavigationStackProps} from './types';

const INPUT_EVENT_TYPES = new Set([
  'click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup',
  'touchstart', 'touchend', 'keydown', 'keyup',
]);

interface Screen {
  key: string;
  props: NavigationScreenProps;
  content: () => VNodeChild;
  end: () => VNodeChild;
}
interface Move {
  top: string;
  under: string;
  kind: 'push' | 'pop' | 'swipe';
  fromTouch?: boolean;
}

const props = withDefaults(defineProps<NavigationStackProps<T>>(), {isInteractivePopEnabled: true});
const container = useTemplateRef<HTMLDivElement>('container');
const cards = useTemplateRef<HTMLDivElement>('cards');
const bar = useTemplateRef<HTMLDivElement>('bar');
const back = useTemplateRef<HTMLButtonElement>('back');
const focus = focusOutlineProps.focusVisible();
const t = useTranslator();
const modality = useInteractionModalityTracking();
watch(container, (element, _, cleanup) => {if (element) cleanup(modality.ref(element));});

const Content = defineComponent({
  props: {render: {type: Function as PropType<() => VNodeChild>, required: true}},
  setup: content => () => h(Fragment, null, [content.render()]),
});
function model(key: string, node: VNode): Screen {
  const children = node.children;
  const slots = children && !Array.isArray(children) && typeof children === 'object'
    ? children as Record<string, (() => VNodeChild) | undefined>
    : null;
  const raw = (node.props ?? {}) as NavigationScreenProps & {
    'back-title'?: NavigationScreenProps['backTitle'];
    'end-content'?: NavigationScreenProps['endContent'];
    'title-display-mode'?: NavigationScreenProps['titleDisplayMode'];
  };
  return {
    key,
    props: {
      title: raw.title,
      backTitle: raw.backTitle ?? raw['back-title'],
      titleDisplayMode: raw.titleDisplayMode ?? raw['title-display-mode'] ?? 'inline',
    },
    content: () => {
      if (slots?.default) return slots.default();
      return (slots ? undefined : children as VNodeChild) ?? raw.children;
    },
    end: () => slots?.end?.() ?? slots?.endContent?.() ?? slots?.['end-content']?.() ?? raw.endContent ?? raw['end-content'],
  };
}
const models = computed(() => [
  model('root', props.root),
  ...props.path.map((entry, index) => model(`screen-${props.getKey?.(entry, index) ?? index}`, props.renderScreen(entry, index))),
]);
const leaving = shallowRef<Screen>();
const move = shallowRef<Move>();
const rendered = computed(() => leaving.value ? [...models.value, leaving.value] : models.value);
const topKey = computed(() => models.value.at(-1)?.key);
const visualTopKey = computed(() => move.value?.top ?? topKey.value);
const underKey = computed(() => move.value?.under ?? models.value.at(-2)?.key);
const barScreens = computed(() => rendered.value.filter(screen => screen.key === visualTopKey.value || screen.key === underKey.value));
const backLabel = computed(() => {
  const index = rendered.value.findIndex(screen => screen.key === visualTopKey.value);
  const previous = rendered.value[index - 1]?.props;
  return previous ? previous.backTitle || previous.title || t('@astryx.navigationStack.back') : null;
});
const collapsed = ref(new Set<string>());
const sources = new Map<string, Element | null>();
let lastActivation: {target: Element; at: number} | undefined;
let pendingSource: Element | null | undefined;
let revision = 0;
let progress = 0;
let release: {velocity: number; at: number} | undefined;
let running = false;
let handles: MotionHandle[] = [];
let inInputTask = false;
let inputTaskTimer: number | undefined;

function screenNode(parent: HTMLElement | null, key: string, attribute: string) {
  return Array.from(parent?.children ?? []).find(node => node.getAttribute(attribute) === key) as HTMLElement | undefined;
}
const cardNode = (key: string) => screenNode(cards.value, key, 'data-navigation-screen');
const barNode = (key: string) => screenNode(bar.value, key, 'data-navigation-bar');
const direction = () => isRtlElement(container.value) ? 'rtl' : 'ltr';
const width = () => cards.value?.clientWidth ?? 0;

const touch = useTouchPresentation();
const presentation = createNavigationPresentation({
  cardNode,
  barNode,
  width,
  direction,
  clearBars: () => isCoarsePointer(container.value?.ownerDocument.defaultView),
});
function settleMounted() {
  const screens = models.value;
  screens.forEach((screen, index) => presentation.settle(screen.key, index < screens.length - 1));
}
function stop() {
  for (const handle of handles) handle.stop();
  handles = [];
  running = false;
}
onMounted(settleMounted);
watch(() => touch.value.isTouch, () => {
  if (!move.value) settleMounted();
}, {flush: 'post'});

function focusAfter(target: Move) {
  const element = container.value;
  if (!element || !isFocusLost(element, element.ownerDocument)) return;
  const key = target.kind === 'pop' ? target.under : target.top;
  const screen = cardNode(key);
  const activeElement = element.ownerDocument.activeElement;
  if (activeElement && (screen?.contains(activeElement) || barNode(key)?.contains(activeElement))) return;
  if (target.kind === 'pop') {
    const source = sources.get(target.top);
    sources.delete(target.top);
    if (isHTMLElement(source) && source.isConnected) {
      focusForLastInput(source, {preventScroll: true}, modality.readModality());
      if (source.ownerDocument.activeElement === source) return;
    }
  }
  const title = (!collapsed.value.has(key) && screen?.querySelector<HTMLElement>('[data-navigation-large-title]'))
    || barNode(key)?.querySelector<HTMLElement>('h2');
  if (title) focusForLastInput(title, {preventScroll: true}, modality.readModality());
}

let lastBackIcon: HTMLElement | undefined;
function fadeBack(target: Move, options: AnimateOptions, wasRunning: boolean) {
  const icon = back.value?.firstElementChild as HTMLElement | null | undefined;
  if (!icon || target.under !== 'root' || target.kind === 'swipe') return;
  const control = animatorFor(icon);
  const pushes = target.kind === 'push';
  const startsNewChevron = pushes && (!wasRunning || lastBackIcon !== icon);
  lastBackIcon = icon;
  if (startsNewChevron) control.set({opacity: 0});
  const from = control.get('opacity');
  const to = pushes ? 1 : 0;
  const delay = startsNewChevron ? resolveMotion(container.value, navigation, 'backChevronPushDelayMs') / 1000 : 0;
  const fade = solveSpring(toSpring(resolveMotion(container.value, springs.navigationBackButton)), {
    from, to, velocity: control.getVelocity('opacity'),
  });
  handles.push(control.play({
    opacity: {
      duration: delay + fade.settleTime(0.001),
      at: time => time <= delay ? from : fade.value(time - delay),
      velocity: time => time <= delay ? 0 : fade.velocity(time - delay),
    },
  }, options));
}

async function animate(
  target: Move, to: 0 | 1, velocity: number | undefined,
  spring: (typeof springs)[keyof typeof springs], wasRunning: boolean, at?: number,
) {
  const id = ++revision;
  running = true;
  const options: AnimateOptions = {
    ...(at === undefined ? inInputTask ? {start: 'next-frame'} : {} : {at}),
    touchRelease: target.kind === 'swipe' || target.fromTouch,
  };
  const screenHandles = presentation.start(target.top, target.under, to, spring, velocity, !options.touchRelease, options);
  handles = [...screenHandles];
  fadeBack(target, options, wasRunning);
  progress = to;

  const finished = await Promise.all(screenHandles.map(handle => handle.finished));
  if (id !== revision || finished.some(value => !value)) return;
  handles = [];
  running = false;
  move.value = undefined;
  leaving.value = undefined;
  await nextTick();
  if (id !== revision) return;
  settleMounted();
  progress = 0;
  if (target.kind !== 'swipe') focusAfter(target);
  const keys = new Set(models.value.map(screen => screen.key));
  for (const key of sources.keys()) if (!keys.has(key)) sources.delete(key);
}

watch(models, () => {
  const view = container.value?.ownerDocument.defaultView;
  const event: unknown = view && Reflect.get(view, 'event');
  if (view && event instanceof view.Event && INPUT_EVENT_TYPES.has(event.type)) markInputTask(view);
}, {flush: 'sync'});

watch(models, async (after, before) => {
  if (after.length === before.length && after.every((screen, i) => screen.key === before[i]?.key)) return;
  const isPrefix = (shorter: Screen[], longer: Screen[]) => shorter.every((item, i) => item.key === longer[i]?.key);
  const previousHandles = handles;
  const wasRunning = running || move.value?.kind === 'swipe';
  const id = ++revision;
  const pushed = after.length === before.length + 1 && isPrefix(before, after);
  const popped = after.length < before.length && isPrefix(after, before);
  const pushedScreen = after.at(-1)!;
  const priorScreen = before.at(-1)!;
  if (!pushed && !popped) {
    stop();
    move.value = undefined;
    leaving.value = undefined;
    release = undefined;
    await nextTick();
    if (id === revision) settleMounted();
    return;
  }
  const releasing = release;
  release = undefined;
  const target: Move = pushed
    ? {kind: 'push', top: pushedScreen.key, under: priorScreen.key}
    : {kind: 'pop', top: priorScreen.key, under: pushedScreen.key, fromTouch: releasing != null};
  const existingTop = cardNode(target.top);
  const existingUnderBar = barNode(target.under);
  if (pushed && pendingSource !== undefined) {
    sources.set(target.top, pendingSource);
    pendingSource = undefined;
  }
  leaving.value = popped ? priorScreen : undefined;
  move.value = target;
  await nextTick();
  if (id !== revision) return;
  if (!wasRunning && !releasing) {
    presentation.write(pushed ? 1 : 0, target.top, target.under, !pushed);
  } else {
    if (pushed && cardNode(target.top) !== existingTop) presentation.enter(target.top);
    if (!existingUnderBar && !releasing) presentation.parkBar(target.under);
  }
  const spring = pushed ? springs.navigationPush : releasing ? springs.navigationInteractivePopFinish : springs.navigationPop;
  const velocity = releasing?.velocity ?? (wasRunning ? undefined : programmaticVelocity(pushed ? 'push' : 'pop'));
  void animate(target, pushed ? 0 : 1, velocity, spring, wasRunning, releasing?.at);
  // Replacement channels inherit motion before the remaining old channels are stopped.
  for (const handle of previousHandles) handle.stop();
});

function recentActivation() {
  return lastActivation && performance.now() - lastActivation.at < 1000 ? lastActivation.target : null;
}
function markInputTask(view: Window) {
  inInputTask = true;
  view.clearTimeout(inputTaskTimer);
  inputTaskTimer = view.setTimeout(() => {inInputTask = false;}, 0);
}
function rememberActivation(event: Event) {
  const view = container.value?.ownerDocument.defaultView;
  if (view) markInputTask(view);
  const target = event.target as Element | null;
  if (target?.nodeType !== 1) return;
  const control = target.closest('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  lastActivation = {target: control?.parentElement?.hasAttribute('data-navigation-screen') ? target : control ?? target, at: performance.now()};
}
const pop = () => {if (props.path.length) props.onPathChange(props.path.slice(0, -1));};
provide(navigationStackKey, {
  push(entry, options) {
    const source = options?.source === undefined ? recentActivation() : options.source;
    // A controlled owner can commit the push in a later render.
    pendingSource = source;
    props.onPathChange([...props.path, entry as T]);
  },
  pop,
  popToRoot() {if (props.path.length) props.onPathChange([]);},
  get depth() {return props.path.length;},
});

function reportTitleCollapse(key: string, value: boolean) {
  if (value) collapsed.value.add(key);
  else collapsed.value.delete(key);
}

useBackSwipes(container, cards, {
  width,
  direction,
  screens() {
    return topKey.value && underKey.value ? {top: topKey.value, under: underKey.value} : null;
  },
  grab(top, under) {
    const x = presentation.grab(top, under);
    stop();
    revision += 1;
    move.value = {top, under, kind: 'swipe'};
    return progressFromScreen(x, width(), direction());
  },
  setProgress(value, top, under) {
    progress = value;
    presentation.write(value, top, under, false);
  },
  progress: () => progress,
  release(top, under, finish, velocity) {
    const current: Move = {top, under, kind: 'swipe'};
    const springBack = (speed: number) => {
      void animate(current, 0, speed,
        progress < 0 ? springs.navigationInteractivePopReturn : springs.navigationInteractivePopFinish,
        true, container.value?.ownerDocument.defaultView?.performance.now());
    };
    if (!finish) {
      springBack(velocity);
      return;
    }
    const attempt = {velocity, at: container.value?.ownerDocument.defaultView?.performance.now() ?? performance.now()};
    release = attempt;
    pop();
    container.value?.ownerDocument.defaultView?.requestAnimationFrame(() => {
      if (release !== attempt) return;
      release = undefined;
      springBack(0);
    });
  },
}, {isEnabled: () => props.isInteractivePopEnabled && props.path.length > 0 && !leaving.value});

onBeforeUnmount(() => {
  revision += 1;
  stop();
  container.value?.ownerDocument.defaultView?.clearTimeout(inputTaskTimer);
});
</script>

<template>
  <div ref="container" v-bind="themeProps('navigation-stack')" role="region" :aria-label="label"
    :data-testid="getTestId(props)" @click.capture="rememberActivation" @keydown.capture="rememberActivation">
    <div ref="bar" class="astryx-navigation-stack__bar">
      <div class="astryx-navigation-stack__bar-base" aria-hidden="true" />
      <div v-for="screen in barScreens" :key="screen.key" :data-navigation-bar="screen.key"
        class="astryx-navigation-stack__bar-layer" :inert="screen.key !== topKey"
        :data-covered-at-rest="!move && screen.key !== topKey || undefined">
        <div data-navigation-bar-clip class="astryx-navigation-stack__bar-clip">
          <div data-navigation-bar-clip-content class="astryx-navigation-stack__bar-content">
            <div data-navigation-bar-background class="astryx-navigation-stack__bar-base" aria-hidden="true" />
            <div />
            <NavigationBarTitle :title="screen.props.title"
              :hidden="screen.props.titleDisplayMode === 'large' && !collapsed.has(screen.key)" />
            <div class="astryx-navigation-stack__bar-end"><Content :render="screen.end" /></div>
            <div data-navigation-bar-dim class="astryx-navigation-stack__dim" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div v-if="backLabel" class="astryx-navigation-stack__back-control" :inert="!!leaving">
        <button ref="back" type="button" data-navigation-back class="astryx-navigation-stack__back"
          v-bind="focus" :aria-label="backLabel" @click="pop">
          <Icon icon="chevronLeft" color="inherit" />
        </button>
      </div>
    </div>
    <div ref="cards" class="astryx-navigation-stack__cards">
      <div v-for="screen in rendered" :key="screen.key" class="astryx-navigation-stack__screen"
        :data-navigation-screen="screen.key" :data-navigation-top="screen.key === topKey || undefined"
        :data-covered-hidden="screen.key !== visualTopKey && screen.key !== underKey || undefined"
        :inert="screen.key !== topKey">
        <NavigationViewport :title="screen.props.title" :has-large-title="screen.props.titleDisplayMode === 'large'"
          :hidden="screen.key !== visualTopKey && screen.key !== underKey" @title-collapse="reportTitleCollapse(screen.key, $event)">
          <Content :render="screen.content" />
        </NavigationViewport>
        <div data-navigation-dim class="astryx-navigation-stack__dim" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<style src="./navigationStack.css"></style>
