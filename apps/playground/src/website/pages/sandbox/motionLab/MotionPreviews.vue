<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import MotionCoverageRig from './MotionCoverageRig.vue';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabTokenSlider from './MotionLabTokenSlider.vue';
import {motionLabHref} from './motionLabNavigation';

const pace = ref('reading');
const tabs = [
  {tone: 'before', label: 'Today — per-item cross-fade'},
  {tone: 'after', label: 'Proposed — one indicator travels'},
] as const;
const disclosure = [
  {tone: 'neutral', label: 'Grid tracks — CodeBlock, Chat'},
  {tone: 'neutral', label: 'Height interpolation'},
  {tone: 'after', label: 'Height + offset fade — Collapsible'},
] as const;
const check = [
  {tone: 'before', label: 'Today — real CheckboxInput'},
  {tone: 'neutral', label: 'Draw'},
  {tone: 'after', label: 'Scale'},
] as const;

function pair(before: string, after: string) {
  return [{tone: 'before', label: before}, {tone: 'after', label: after}] as const;
}

const rail = pair('Today — the rail snaps', 'Proposed — the rail animates, the page follows its edge');
const skeleton = pair('Today — content hard-swaps', 'Proposed — crossfade with overlap');
const chips = pair('Today — instant', 'Proposed — scale in, accelerate away');
const reorder = pair('Today — instant', 'Proposed — FLIP on --ease-move');
const stat = pair('Today — replaces itself', 'Proposed — counts');
const nav = pair('Today — snaps on hover', 'State token, fine pointers only');
const outline = pair('Today — top and height', 'Proposed — transform only');
const progress = pair('Today — real ProgressBar, width', 'Proposed — transform: scaleX');
</script>

<template>
  <MotionLabPageFrame title="Live previews"
    intro="The coverage work, each as a working before-and-after. Every control writes a real token, so a value settled here is settled everywhere. Turn the rail up to 4× to judge a curve, then back to 1× to judge whether it is too slow — those are different questions and they need different speeds."
    decides="Sliding indicators, disclosure convergence, the rail, chips, skeletons, lists.">
    <Banner status="info" title="Ordered by impact per unit of work">
      <template #description>
        <Text>This is the brief’s where-to-start list with the presence work removed, since that has
          <Link :href="motionLabHref('/pages/motion-lab/exit-gap/')">its own page</Link>
          and is the one thing here blocked on a policy decision. Everything below is unblocked and can start as soon as the tokens land.
        </Text>
      </template>
    </Banner>

    <MotionLabDemoCard title="Sliding indicators"
      question="TabList and SegmentedControl share one decision. A travelling indicator crossing five tabs feels different from one crossing two — judge it on the long jump, not the short one.">
      <template #badges><Badge variant="error" label="ADD" /></template>
      <MotionLabComparePanes :panes="tabs">
        <template #before><MotionCoverageRig rig="tabs" mode="before" /></template>
        <template #after><MotionCoverageRig rig="tabs" mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <MotionLabTokenSlider token="--duration-reveal" label="travel" :max="700" />
        <Text type="supporting" color="secondary">
          Both panes use Core’s <code>TabList</code>. The proposed pane hides the individual tab markers and positions one
          indicator over the selected tab. A <code>ResizeObserver</code> keeps the measurement current as the tabs size themselves.
        </Text>
        <Text type="supporting" color="secondary">
          The proposed pane uses <code>--ease-move</code> rather than the entry curve, because the indicator is already on screen:
          it needs a legible path, not an arrival accent. This is also the strongest candidate for the
          <code>layout</code> spring, since a travelling indicator is exactly the interruptible case.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Disclosure bake-off"
      question="Nine surfaces, three techniques, and the newest component uses the one nobody else does. Settle it before more disclosure surfaces get built.">
      <template #badges><Badge variant="warning" label="PARTIAL — three techniques" /></template>
      <MotionLabComparePanes :panes="disclosure">
        <template #neutral="{pane}">
          <MotionCoverageRig v-if="pane.label === disclosure[0].label" rig="disclosure" technique="grid" title="Grid tracks" />
          <MotionCoverageRig v-else rig="disclosure" technique="height" title="Height" />
        </template>
        <template #after><MotionCoverageRig rig="disclosure" technique="offset" title="Collapsible" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <MotionLabTokenSlider token="--duration-reveal" label="reveal" :max="700" />
        <Text type="supporting" color="secondary">
          There is probably no single winner. A table row cannot be a grid container, so Table row expansion and Table tree
          cannot use the grid-track technique whatever the bake-off concludes. The realistic outcome is one default plus a documented
          exception — which is worth writing down as the decision, rather than discovering it halfway through the convergence work.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="SideNav rail collapse"
      question="The rail's own width, not just the chevron. width is a layout property, so this is a deliberate criterion-6 exception — does it earn one?">
      <template #badges><Badge variant="error" label="ADD" /></template>
      <MotionLabComparePanes :panes="rail">
        <template #before><MotionCoverageRig rig="rail" mode="before" /></template>
        <template #after><MotionCoverageRig rig="rail" mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting" color="secondary">
          Both panes are the real <code>AppShell</code> and <code>SideNav</code>, collapsed through SideNav’s own controlled
          <code>collapsible</code> config. The proposal animates the rail’s width on the lab’s collapse-and-expand
          duration (<code>--duration-reveal</code>) and decelerating curve (<code>--ease-entry</code>), so tuning either token reaches it.
          The content is AppShell’s flex sibling, so its edge follows the rail in the same frame with no script per frame.
          The page is anchored to that edge (<code>margin-inline: 0 auto</code>) rather than centered in its own widening space,
          so it moves with the rail instead of half as far, and never re-centers. Reduce Motion snaps.
        </Text>
        <Text type="supporting" color="secondary">
          The transform alternative — translate the rail and clip it — keeps the animation on the compositor but leaves
          the content beside it un-reflowed until the end, which reads worse than the layout cost.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Skeleton → content"
      question="The archetypal hard swap. The failure is that it happens at a moment the user cannot predict.">
      <template #badges><Badge variant="error" label="ADD" /></template>
      <MotionLabComparePanes :panes="skeleton">
        <template #before><MotionCoverageRig rig="skeleton" mode="before" /></template>
        <template #after><MotionCoverageRig rig="skeleton" mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody><MotionLabTokenSlider token="--duration-state" label="crossfade" :max="400" /></MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Chip add and remove"
      question="Tokenizer, Token and FileInput share this. Removal is the hard half: the chip has to leave while its neighbours close the gap.">
      <template #badges><Badge variant="error" label="ADD" /></template>
      <MotionLabComparePanes :panes="chips">
        <template #before><MotionCoverageRig rig="chips" mode="before" /></template>
        <template #after><MotionCoverageRig rig="chips" mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <MotionLabTokenSlider token="--duration-enter" label="add" :max="500" />
        <MotionLabTokenSlider token="--duration-exit" label="remove" :max="500" />
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="List add, remove and reorder"
      question="Reorder is movement the user did not initiate, so it has to be followable. This is the strongest argument for the layout spring.">
      <template #badges><Badge variant="error" label="ADD" /></template>
      <MotionLabComparePanes :panes="reorder">
        <template #before><MotionCoverageRig rig="reorder" mode="before" /></template>
        <template #after><MotionCoverageRig rig="reorder" mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting" color="secondary">
          FLIP — measure, move, invert, play — is the technique here because the rows are genuinely re-laid-out and only the visual
          correction is animated. Try it at 4×: a shuffle that is legible at 4× and illegible at 1× means the duration is too short,
          not that the technique is wrong.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <Grid :columns="{minWidth: 420, max: 2}" :gap="4">
      <MotionLabDemoCard title="Checkbox tick"
        question="A high-frequency surface, so criterion 2 applies: the answer may be that it should be almost nothing.">
        <template #badges><Badge variant="error" label="ADD" /></template>
        <MotionLabComparePanes :panes="check">
          <template #before><MotionCoverageRig rig="check" technique="hard" /></template>
          <template #neutral><MotionCoverageRig rig="check" technique="draw" /></template>
          <template #after><MotionCoverageRig rig="check" technique="scale" /></template>
        </MotionLabComparePanes>
      </MotionLabDemoCard>

      <MotionLabDemoCard title="Stat value change"
        question="A change of 4 and a change of 4,000 look identical today. Needs a delta threshold, or a jump from 12 to 1,300,000 spins for a second.">
        <template #badges><Badge variant="error" label="ADD" /></template>
        <MotionLabComparePanes :panes="stat">
          <template #before><MotionCoverageRig rig="stat" mode="before" /></template>
          <template #after><MotionCoverageRig rig="stat" mode="after" /></template>
        </MotionLabComparePanes>
      </MotionLabDemoCard>

      <MotionLabDemoCard title="NavItem hover tint"
        question="Hover a row in each pane. Today the tint snaps on; the proposal fades it on the state token, and narrows the hover gate to a fine pointer that hovers.">
        <template #badges><Badge variant="error" label="ADD" /></template>
        <MotionLabComparePanes :panes="nav">
          <template #before><MotionCoverageRig rig="nav" mode="before" /></template>
          <template #after><MotionCoverageRig rig="nav" mode="after" /></template>
        </MotionLabComparePanes>
      </MotionLabDemoCard>

      <MotionLabDemoCard title="Outline marker"
        question="The marker follows the reading position, so on a scroll-linked page it moves on every scroll frame. Switch to the scroll rate: top and height re-lay-out the list each frame; transform never does.">
        <template #badges><Badge variant="warning" label="PARTIAL" /></template>
        <SegmentedControl label="How fast the marker moves on" size="sm" :value="pace" :on-change="value => pace = value">
          <SegmentedControlItem value="reading" label="Reading pace" />
          <SegmentedControlItem value="scroll" label="Scroll rate" />
        </SegmentedControl>
        <MotionLabComparePanes :panes="outline">
          <template #before><MotionCoverageRig rig="outline" mode="before" :interval-ms="pace === 'reading' ? 1700 : 250" /></template>
          <template #after><MotionCoverageRig rig="outline" mode="after" :interval-ms="pace === 'reading' ? 1700 : 250" /></template>
        </MotionLabComparePanes>
        <MotionLabDemoBody>
          <Text type="supporting" color="secondary">
            The proposed marker uses a CSS transition on transform, so a move that starts mid-slide begins from where the marker is.
            The public useAnimator keeps each channel’s velocity through an interrupted move, but it drives one scale, not scaleY,
            so it can move this 1px marker but not stretch it to the item’s height.
          </Text>
        </MotionLabDemoBody>
      </MotionLabDemoCard>
    </Grid>

    <MotionLabDemoCard title="ProgressBar fill"
      question="Width against transform for the determinate fill. Width re-lays out the bar every frame; scaleX stays on the compositor but squashes the rounded ends.">
      <template #badges><Badge variant="warning" label="PARTIAL" /></template>
      <MotionLabComparePanes :panes="progress">
        <template #before><MotionCoverageRig rig="progress" mode="before" /></template>
        <template #after><MotionCoverageRig rig="progress" mode="after" /></template>
      </MotionLabComparePanes>
    </MotionLabDemoCard>

    <VStack :gap="2">
      <Heading :level="2">What is not here</Heading>
      <Text color="secondary">
        Around twenty more previews are specified but not built — ContextMenu’s pointer-anchored origin, CommandPalette filter motion,
        TreeList depth, TransferList’s cross-container move, Carousel, Calendar month change, Slider keyboard step, Resizable snap.
        Each one has a written brief saying what it must demonstrate, on
        <Link :href="motionLabHref('/pages/motion-lab/preview-plan/')">Preview plan</Link>.
        The ones above were built first because each settles a decision that blocks other work.
      </Text>
    </VStack>
  </MotionLabPageFrame>
</template>
