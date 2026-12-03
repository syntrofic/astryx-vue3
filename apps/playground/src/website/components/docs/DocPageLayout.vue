<script setup lang="ts">
/**
 * 文档页骨架 —— 移植上游 apps/docsite/src/components/docs/DocPageLayout.tsx。
 * display-1 标题 + large secondary 描述 + Divider + 内容；
 * ≥1024 右侧 sticky outline aside，<1024 顶部 sticky Selector 跳跃菜单。
 */
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import {Divider} from '@syntrofic/core/Divider';
import {Outline, type OutlineItem} from '@syntrofic/core/Outline';
import {Selector} from '@syntrofic/core/Selector';

const props = withDefaults(defineProps<{
  title: string;
  description?: string;
  outline?: OutlineItem[];
  /** 首项为 section 标题时把它并到页面顶部 —— 上游总是 true 的语义默认。 */
  topContentPadding?: boolean;
}>(), {
  description: undefined,
  outline: undefined,
  topContentPadding: false,
});

const hasOutline = computed(() => (props.outline?.length ?? 0) > 0);

/* ---- scroll-spy 激活章节 ---- */
const activeId = ref<string | undefined>(undefined);
function handleActiveIdChange(id: string) {
  activeId.value = id;
}

/* ---- 移动端跳跃菜单高度 → --docs-anchor-offset（锚点 scroll-margin 用） ---- */
const rowRef = useTemplateRef<HTMLElement>('row');
const selectorWrapRef = useTemplateRef<HTMLElement>('selectorWrap');
let observer: ResizeObserver | null = null;

onMounted(() => {
  // Direct-anchor landings: seed the scroll-spy selection before the
  // IntersectionObserver first reports, so the outline/mobile selector never
  // flashes or retains the first section instead of the requested fragment.
  const fragment = window.location.hash.split('#')[2];
  if (fragment && props.outline?.some(item => item.id === fragment)) {
    activeId.value = fragment;
  }
  window.addEventListener('scroll', resetActiveAtTop, {passive: true});
  const row = rowRef.value;
  const wrap = selectorWrapRef.value;
  if (!row || !wrap || typeof ResizeObserver === 'undefined') return;
  const apply = () => {
    row.style.setProperty('--docs-anchor-offset', `${wrap.offsetHeight}px`);
  };
  observer = new ResizeObserver(apply);
  observer.observe(wrap);
  apply();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('scroll', resetActiveAtTop);
});

/** Above the first section heading the first outline entry stays active. */
function resetActiveAtTop() {
  const first = props.outline?.[0]?.id;
  const heading = first ? document.getElementById(first) : null;
  if (!first || !heading) return;
  if (heading.getBoundingClientRect().top > 160) activeId.value = first;
}

/* ---- 移动端 Selector：滚动到章节并写入 fragment ---- */
const selectorValue = computed(() => activeId.value ?? props.outline?.[0]?.id ?? '');

function handleJump(value: unknown) {
  const id = String(value);
  const element = document.getElementById(id);
  element?.scrollIntoView({behavior: 'smooth', block: 'start'});
  const routeMatch = /^#([^#]*)/.exec(window.location.hash);
  const routePart = routeMatch ? routeMatch[1] : '';
  window.history.pushState(null, '', `#${routePart}#${id}`);
}

const selectorOptions = computed(() =>
  (props.outline ?? []).map(item => ({
    value: item.id,
    label: item.label,
  })),
);
</script>

<template>
  <div ref="row" class="docs-layout-row">
    <Section
      variant="transparent"
      :max-width="800"
      :padding="6"
      :class="['docs-article', {'docs-article--centered': !hasOutline}]"
      width="100%">
      <VStack :gap="10" align="start">
        <VStack :gap="4" align="start" width="100%">
          <Heading :level="1" type="display-1">{{ title }}</Heading>
          <Text v-if="description" type="large" weight="normal" color="secondary">{{ description }}</Text>
          <Divider
            width="100%"
            :class="{'docs-title-divider--outline': hasOutline}" />
        </VStack>
        <div ref="selectorWrap" class="docs-mobile-outline" style="width: 100%">
          <Selector
            v-if="hasOutline"
            label="On this page"
            :is-label-hidden="true"
            width="100%"
            :options="selectorOptions"
            :value="selectorValue"
            @change="handleJump" />
        </div>
        <slot />
      </VStack>
    </Section>
    <aside v-if="hasOutline" class="docs-outline-aside">
      <Outline
        :items="outline ?? []"
        :active-id="activeId"
        density="compact"
        @active-id-change="handleActiveIdChange" />
    </aside>
  </div>
</template>
