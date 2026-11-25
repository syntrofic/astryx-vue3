<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {ref, useTemplateRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ScrollableArea, type ScrollableAreaProps} from '@syntrofic/core/ScrollableArea';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import StoryItems from './scrollableAreaStoryItems.vue';

withDefaults(defineProps<{
  scene: string;
  axis?: ScrollableAreaProps['axis']; label?: string; role?: ScrollableAreaProps['role'];
  overscroll?: ScrollableAreaProps['overscroll']; stickyContainment?: ScrollableAreaProps['stickyContainment'];
}>(), {
  axis: 'block', label: 'Scrollable example', role: 'group', overscroll: 'allow', stickyContainment: 'whenScrollable',
});
const hasOverflow = ref(false);
const activations = ref(0);
const rtlArea = useTemplateRef<InstanceType<typeof ScrollableArea>>('rtlArea');
const policies = ['allow', 'contain'] as const;

function scrollToInlineEnd() {
  const viewport = rtlArea.value?.el;
  const view = viewport?.ownerDocument.defaultView;
  if (viewport && view) viewport.scrollLeft += view.getComputedStyle(viewport).direction === 'rtl' ? -160 : 160;
}
</script>

<template>
  <div v-if="scene === 'Playground'" class="scroll-story-canvas">
    <ScrollableArea :axis="axis" :label="label" :role="role" :overscroll="overscroll" :sticky-containment="stickyContainment"
      class="scroll-story-viewport">
      <StoryItems :count="8" :rail="axis === 'block' ? 'vertical' : 'horizontal'" />
    </ScrollableArea>
  </div>

  <VStack v-else-if="scene === 'ConditionalKeyboardAccess'" :gap="3" class="scroll-story-canvas">
    <HStack :gap="2" h-align="start">
      <Button :label="hasOverflow ? 'Make content fit' : 'Make content overflow'" :on-click="() => hasOverflow = !hasOverflow" />
      <Text type="supporting" color="secondary">
        Tab after toggling. The viewport is skipped when content fits and joins the tab order when content overflows.
      </Text>
    </HStack>
    <ScrollableArea axis="block" label="Conditional activity list" role="region" data-evidence="conditional-tabindex"
      class="scroll-story-viewport scroll-story-viewport--compact">
      <StoryItems :count="hasOverflow ? 8 : 1" rail="vertical" />
    </ScrollableArea>
  </VStack>

  <HStack v-else-if="scene === 'Overscroll'" :gap="4" class="scroll-story-canvas">
    <VStack v-for="policy in policies" :key="policy" :gap="2">
      <Text weight="semibold">{{ policy }}</Text>
      <ScrollableArea axis="block" :label="`${policy} outer activity`" overscroll="allow"
        class="scroll-story-viewport scroll-story-nested-outer">
        <VStack :gap="3" class="scroll-story-padding">
          <Text>Scroll the nested areas, then continue at each edge.</Text>
          <ScrollableArea axis="block" :label="`${policy} fitting nested area`" :overscroll="policy"
            :data-evidence="`${policy}-fitting-nested`" class="scroll-story-nested-viewport">
            <StoryItems :count="1" rail="vertical" />
          </ScrollableArea>
          <ScrollableArea axis="block" :label="`${policy} overflowing nested area`" :overscroll="policy"
            :data-evidence="`${policy}-overflowing-nested`" class="scroll-story-nested-viewport">
            <StoryItems :count="6" rail="vertical" />
          </ScrollableArea>
          <StoryItems :count="4" rail="vertical" />
        </VStack>
      </ScrollableArea>
    </VStack>
  </HStack>

  <VStack v-else-if="scene === 'StickyLogicalEdges'" :gap="4" class="scroll-story-canvas">
    <Text weight="semibold">Inline start and end</Text>
    <ScrollableArea axis="inline" label="Inline sticky examples" data-evidence="sticky-inline"
      class="scroll-story-viewport scroll-story-viewport--wide">
      <div class="scroll-story-horizontal">
        <div class="scroll-story-sticky scroll-story-inline-start"><span data-stuck="inline-start">inline-start</span></div>
        <StoryItems :count="4" rail="horizontal" />
        <div class="scroll-story-sticky scroll-story-inline-end"><span data-stuck="inline-end">inline-end</span></div>
      </div>
    </ScrollableArea>
    <Text weight="semibold">Block start and end</Text>
    <ScrollableArea axis="block" label="Block sticky examples" data-evidence="sticky-block"
      class="scroll-story-viewport scroll-story-viewport--wide">
      <div class="scroll-story-vertical">
        <div class="scroll-story-sticky scroll-story-block-start"><span data-stuck="block-start">block-start</span></div>
        <StoryItems :count="5" rail="vertical" />
        <div class="scroll-story-sticky scroll-story-block-end"><span data-stuck="block-end">block-end</span></div>
      </div>
    </ScrollableArea>
    <Text weight="semibold">Both axes</Text>
    <ScrollableArea axis="both" label="Two-axis sticky examples" data-evidence="sticky-both"
      class="scroll-story-viewport scroll-story-viewport--wide">
      <div class="scroll-story-two-axis">
        <div class="scroll-story-sticky scroll-story-inline-start scroll-story-block-start">
          <span data-stuck="inline-start">inline-start</span> · <span data-stuck="block-start">block-start</span>
        </div>
        <div v-for="cell in 14" :key="cell" class="scroll-story-card">Cell {{ cell }}</div>
        <div class="scroll-story-sticky scroll-story-inline-end scroll-story-block-end">
          <span data-stuck="inline-end">inline-end</span> · <span data-stuck="block-end">block-end</span>
        </div>
      </div>
    </ScrollableArea>
  </VStack>

  <div v-else-if="scene === 'FittingStickyPassthrough'" class="scroll-story-canvas">
    <ScrollableArea axis="block" label="Outer Sticky owner" data-sticky-outer="true"
      class="scroll-story-viewport scroll-story-pass-outer">
      <div class="scroll-story-padding scroll-story-pass-content">
        <div class="scroll-story-pass-spacer">
          <Text>Scroll until the fitting inner area reaches the outer viewport.</Text>
        </div>
        <ScrollableArea axis="block" label="Fitting inner area" data-sticky-fitting-area="true" class="scroll-story-pass-inner">
          <div class="scroll-story-pass-inner-content">
            <div data-sticky-passthrough="true" class="scroll-story-sticky scroll-story-block-start">Sticky passes through the fitting area</div>
            <Text type="supporting">This content fits, so the inner viewport uses clip and does not capture Sticky.</Text>
          </div>
        </ScrollableArea>
        <Text type="supporting">Explicit containment keeps the fitting viewport as a Sticky boundary.</Text>
        <ScrollableArea axis="block" label="Explicit fitting Sticky boundary" sticky-containment="always"
          data-sticky-contained-area="true" class="scroll-story-pass-inner">
          <div class="scroll-story-pass-inner-content">
            <div class="scroll-story-sticky scroll-story-block-start">Sticky stays with this fitting area</div>
          </div>
        </ScrollableArea>
        <div class="scroll-story-pass-tail" />
      </div>
    </ScrollableArea>
  </div>

  <VStack v-else-if="scene === 'LogicalDirections'" :gap="4" class="scroll-story-canvas">
    <Text weight="semibold">LTR inline axis</Text>
    <ScrollableArea axis="inline" label="LTR projects" data-evidence="writing-ltr" class="scroll-story-viewport">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
    <Text weight="semibold">RTL inline axis</Text>
    <ScrollableArea axis="inline" label="RTL projects" dir="rtl" data-evidence="writing-rtl" class="scroll-story-viewport">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
    <Text weight="semibold">vertical-rl inline axis</Text>
    <ScrollableArea axis="inline" label="Vertical projects" data-evidence="writing-vertical-rl" class="scroll-story-writing-vertical">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
  </VStack>

  <VStack v-else-if="scene === 'RTLBehaviorProbe'" :gap="3" class="scroll-story-canvas">
    <Button label="Scroll inline end" data-rtl-scroll-button="true" :on-click="scrollToInlineEnd" />
    <ScrollableArea ref="rtlArea" axis="inline" label="Logical direction probe" data-rtl-scroll-probe="true" class="scroll-story-viewport">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
  </VStack>

  <VStack v-else-if="scene === 'TransformedClippedAncestor'" :gap="2" class="scroll-story-canvas">
    <Text type="supporting" color="secondary">The native viewport remains clickable inside a perspective ancestor and a clipped rounded frame.</Text>
    <div class="scroll-story-transformed">
      <div class="scroll-story-clipped">
        <ScrollableArea axis="block" label="Transformed clipped activity" data-evidence="transformed-clipped"
          class="scroll-story-viewport scroll-story-viewport--compact">
          <VStack :gap="2" class="scroll-story-padding">
            <Button label="Activate clipped target" data-transform-hit-target="true" :on-click="() => activations++" />
            <Text data-transform-hit-count="true">Activations: {{ activations }}</Text>
            <StoryItems :count="5" rail="vertical" />
          </VStack>
        </ScrollableArea>
      </div>
    </div>
  </VStack>

  <div v-else-if="scene === 'NarrowContainer'" class="scroll-story-canvas">
    <div class="scroll-story-narrow-host">
      <ScrollableArea axis="block" label="Narrow activity" data-evidence="narrow-container"
        class="scroll-story-viewport scroll-story-viewport--narrow">
        <VStack :gap="2" class="scroll-story-padding">
          <Text>Percentage-width viewport inside a 280px container, with a long unbroken token below.</Text>
          <p class="scroll-story-copy">LongUnbrokenIdentifier_0123456789_ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz</p>
          <StoryItems :count="6" rail="vertical" />
        </VStack>
      </ScrollableArea>
    </div>
  </div>

  <div v-else-if="scene === 'ContainerIntegration'" class="scroll-story-canvas">
    <Section :padding="4" :width="340">
      <ScrollableArea axis="block" label="Full-bleed activity" is-full-bleed :padding="3"
        data-evidence="container-integration" class="scroll-story-container-viewport">
        <StoryItems :count="6" rail="vertical" />
      </ScrollableArea>
    </Section>
  </div>

  <VStack v-else-if="scene === 'NativeScrollbarPresentation'" :gap="4" class="scroll-story-canvas">
    <Text weight="semibold">Platform default with neutral thumb</Text>
    <ScrollableArea axis="inline" label="Default native scrollbar" data-evidence="scrollbar-default" class="scroll-story-viewport">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
    <Text weight="semibold">Thin width and stable gutter</Text>
    <ScrollableArea axis="inline" label="Thin stable native scrollbar" data-evidence="scrollbar-thin-stable"
      class="scroll-story-viewport scroll-story-scrollbar-thin">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
    <Text weight="semibold">Consumer neutral override, transparent track</Text>
    <ScrollableArea axis="inline" label="Neutral native scrollbar" data-evidence="scrollbar-neutral"
      class="scroll-story-viewport scroll-story-scrollbar-neutral">
      <StoryItems :count="6" rail="horizontal" />
    </ScrollableArea>
  </VStack>
</template>

<style>
.scroll-story-canvas { padding: var(--spacing-4); background-color: var(--color-background-body); }
.scroll-story-viewport { inline-size: 340px; block-size: 180px; border: 1px solid var(--color-border-emphasized); border-radius: var(--radius-container); background-color: var(--color-background-surface); }
.scroll-story-viewport--wide { inline-size: 460px; }
.scroll-story-viewport--compact { inline-size: 260px; block-size: 140px; }
.scroll-story-viewport--narrow { inline-size: 100%; block-size: 140px; }
.scroll-story-container-viewport { block-size: 180px; }
.scroll-story-narrow-host { inline-size: 280px; padding: var(--spacing-2); border: 1px dashed var(--color-border-emphasized); }
.scroll-story-padding { padding: var(--spacing-3); }
.scroll-story-copy { margin: 0; font-family: var(--font-family-body); color: var(--color-text-primary); }
.scroll-story-copy--supporting { color: var(--color-text-secondary); }
.scroll-story-card { inline-size: 150px; min-block-size: 96px; box-sizing: border-box; padding: var(--spacing-3); border-radius: var(--radius-element); background-color: var(--color-background-muted); flex-shrink: 0; }
.scroll-story-horizontal { display: flex; gap: var(--spacing-2); inline-size: 920px; min-block-size: 150px; align-items: stretch; padding: var(--spacing-2); }
.scroll-story-vertical { display: grid; gap: var(--spacing-2); padding: var(--spacing-2); }
.scroll-story-two-axis { position: relative; display: grid; grid-template-columns: repeat(4, 180px); grid-template-rows: repeat(4, 120px); gap: var(--spacing-2); inline-size: 760px; block-size: 540px; padding: var(--spacing-2); }

.scroll-story-sticky {
  position: sticky; z-index: 1; align-self: start; padding: var(--spacing-2); border-radius: var(--radius-element);
  background-color: var(--color-neutral); font-family: var(--font-family-body); color: var(--color-text-primary);
}
.scroll-story-inline-start { inset-inline-start: 0; }
.scroll-story-inline-end { inset-inline-end: 0; }
.scroll-story-block-start { inset-block-start: 0; }
.scroll-story-block-end { inset-block-end: 0; align-self: end; }
@supports (container-type: scroll-state) { .scroll-story-sticky { container-type: scroll-state; } }
@container scroll-state(stuck: inline-start) { .scroll-story-sticky > [data-stuck='inline-start'] { background-color: var(--color-accent-muted); } }
@container scroll-state(stuck: inline-end) { .scroll-story-sticky > [data-stuck='inline-end'] { background-color: var(--color-accent-muted); } }
@container scroll-state(stuck: block-start) { .scroll-story-sticky > [data-stuck='block-start'] { background-color: var(--color-accent-muted); } }
@container scroll-state(stuck: block-end) { .scroll-story-sticky > [data-stuck='block-end'] { background-color: var(--color-accent-muted); } }

.scroll-story-nested-viewport { inline-size: 280px; block-size: 140px; border: 1px dashed var(--color-border-emphasized); border-radius: var(--radius-element); }
.scroll-story-nested-outer { inline-size: 320px; block-size: 300px; }
.scroll-story-pass-outer { inline-size: 360px; block-size: 220px; }
.scroll-story-pass-content { min-block-size: 720px; }
.scroll-story-pass-spacer { block-size: 180px; display: flex; align-items: center; }
.scroll-story-pass-inner { block-size: 140px; border: 1px dashed var(--color-border-emphasized); border-radius: var(--radius-element); }
.scroll-story-pass-inner-content { block-size: 120px; padding: var(--spacing-2); }
.scroll-story-pass-tail { block-size: 360px; }
.scroll-story-writing-vertical { writing-mode: vertical-rl; inline-size: 220px; block-size: 280px; }
.scroll-story-scrollbar-thin { scrollbar-width: thin; scrollbar-gutter: stable both-edges; }
.scroll-story-scrollbar-neutral { scrollbar-color: var(--color-neutral) transparent; }
.scroll-story-transformed { inline-size: 360px; transform: perspective(700px) rotateY(0deg); }
.scroll-story-clipped { overflow: clip; border: 1px solid var(--color-border-emphasized); border-radius: var(--radius-container); }
</style>
