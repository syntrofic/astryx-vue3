<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, ref, useTemplateRef} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Slider} from '@syntrofic/core/Slider';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabRunner from './MotionLabRunner.vue';
import styles from './MotionLab.module.css';
import {motionLabHref} from './motionLabNavigation';
import {useMotionLab} from './motionLabStore';
import {SPRINGS} from './motionTokens';
import {createSpring, plotPath, type Spring} from './spring';

const {springs, setSpring} = useMotionLab();
const ceiling = 0.3;
const escapeHatch = ref<string>(SPRINGS[0]!.name);
const interrupt = useTemplateRef<InstanceType<typeof MotionLabRunner>>('interrupt');
const hatch = computed(() => springs.value[escapeHatch.value]!);
const hatchSpring = computed(() => createSpring(hatch.value.duration, hatch.value.bounce));
const cards = computed(() => SPRINGS.map(spec => {
  const tuned = springs.value[spec.name]!;
  const spring = createSpring(tuned.duration, tuned.bounce);
  return {...spec, tuned, spring, plot: springPlot(spring)};
}));
const bouncy = computed(() => cards.value.filter(card => card.tuned.bounce > ceiling).length);
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
const fallbackCode = computed(() => `/* No JS dependency. Shape only: an interruption restarts from rest. */
.thing {
  transition-property: transform;
  transition-duration: ${Math.round(hatchSpring.value.duration * 1000)}ms;
  transition-timing-function: ${hatchSpring.value.linear(16)};
}`);
const themeAxisCode = `export interface MotionScaleConfig {
  fast: number;    // 175 — micro-interactions
  medium: number;  // 410 — entrance and exit
  slow?: number;   // 975 — continuous
  ratio: number;   // 0.75 — min = base × ratio, max = base ÷ ratio
  easing?: string; // overrides --ease-standard

  // Proposed, and the decision this page is asking for. Optional is not the
  // same as cheap: once themes ship without it, a theme author who tunes
  // duration and finds springs unmoved has been told the contract covers
  // motion when it covers only half of it.
  spring?: Record<'press' | 'swap' | 'panel' | 'layout', {duration: number; bounce: number}>;
}`;

const plotWidth = 380;
const plotHeight = 148;
const pad = 18;
const tail = 1.5;
const nominalX = pad + (plotWidth - pad * 2) / tail;

function springPlot(spring: Spring) {
  const yMin = -0.08;
  const yMax = Math.max(1.2, spring.overshoot() + 0.1);
  const target = plotHeight - pad - ((1 - yMin) / (yMax - yMin)) * (plotHeight - pad * 2);
  const path = plotPath(x => spring.sample(x * spring.duration * tail), plotWidth, plotHeight, pad, yMin, yMax);
  return {target, path};
}
</script>

<template>
  <MotionLabPageFrame title="Springs"
    intro="A spring is described by duration and bounce, not by a curve, and it has no CSS representation at all — which is why the proposal keeps springs in the JS mirror rather than the token file. What they buy is interruption: a spring carries velocity through a change of target, where a keyframe restarts from zero. That is the whole case for having them, and it only pays off in gesture-driven and interruptible motion."
    decides="Whether the four named springs feel right, and whether they belong in the theme contract.">
    <template #badges><Badge variant="info" label="JS mirror only — no CSS form" /></template>

    <Banner :status="bouncy > 0 ? 'warning' : 'info'"
      :title="bouncy > 0 ? `${bouncy} spring(s) tuned past bounce 0.3` : 'Bounce belongs in 0.1–0.3 for a crisp library'">
      <template #description>
        <Text>Rubric criterion 11 is that visible bounce is for drag-to-dismiss and playful moments; a dashboard stays crisp.
          Every slider below runs to 0.6 on purpose. At bounce {{ ceiling }} the box passes its target by
          {{ pct(createSpring(0.4, ceiling).overshoot() - 1) }} and settles back; at 0.6 it passes by
          {{ pct(createSpring(0.4, 0.6).overshoot() - 1) }} and reads as a toy. Overshoot depends only on bounce, not on duration,
          so this is the one number worth arguing about — and it is easier to agree on by looking than by reading it.
        </Text>
      </template>
    </Banner>

    <Grid :columns="{minWidth: 420, max: 2}" :gap="4">
      <MotionLabDemoCard v-for="card in cards" :key="card.name" :title="card.name" :question="card.use">
        <template #badges>
          <Badge v-if="card.tuned.bounce > ceiling" variant="warning" :label="`bounce ${card.tuned.bounce.toFixed(2)} — past crisp`" />
          <Badge v-else :label="`${Math.round(card.tuned.duration * 1000)}ms · bounce ${card.tuned.bounce.toFixed(2)}`" />
        </template>
        <MotionLabDemoBody>
          <svg :class="styles.curveCanvas" :width="plotWidth" :height="plotHeight" style="max-width: 100%; height: auto"
            :viewBox="`0 0 ${plotWidth} ${plotHeight}`" role="img"
            :aria-label="`Spring position over time, duration ${card.tuned.duration} seconds, bounce ${card.tuned.bounce}`">
            <line :x1="pad" :y1="card.plot.target" :x2="plotWidth - pad" :y2="card.plot.target"
              stroke="var(--color-border)" stroke-dasharray="3 3" />
            <line :x1="nominalX" :y1="pad" :x2="nominalX" :y2="plotHeight - pad"
              stroke="var(--color-text-tertiary, #8a8a8a)" stroke-dasharray="2 4" />
            <path :d="card.plot.path" fill="none" stroke="var(--color-brand)" stroke-width="2" />
          </svg>
          <VStack :gap="1" style="width: 100%">
            <Text type="supporting" color="secondary">spring — <code>{{ card.name }}</code></Text>
            <MotionLabRunner :spring="card.tuned" />
            <Text type="supporting" color="secondary">
              CSS counterpart — <code>{{ card.cssCounterpart[0] }}</code> + <code>{{ card.cssCounterpart[1] }}</code>
            </Text>
            <MotionLabRunner :duration-token="card.cssCounterpart[0]" :ease-token="card.cssCounterpart[1]" />
          </VStack>
          <div class="lab-spring-slider">
            <Slider label="Duration" :value="card.tuned.duration" :min="0.1" :max="1.2" :step="0.05"
              value-display="text" :format-value="value => `${value.toFixed(2)}s`"
              :on-change="value => setSpring(card.name, {duration: value, bounce: card.tuned.bounce})" />
          </div>
          <div class="lab-spring-slider">
            <Slider label="Bounce" :value="card.tuned.bounce" :min="0" :max="0.6" :step="0.05"
              value-display="text" :format-value="value => value.toFixed(2)"
              :on-change="value => setSpring(card.name, {duration: card.tuned.duration, bounce: value})" />
          </div>
          <MetadataList :columns="2" :label="{position: 'top'}">
            <MetadataListItem label="Duration"><Text class="lab-spring-mono">{{ card.spring.duration.toFixed(2) }}s</Text></MetadataListItem>
            <MetadataListItem label="Bounce"><Text class="lab-spring-mono">{{ card.spring.bounce.toFixed(2) }}</Text></MetadataListItem>
            <MetadataListItem label="Overshoot"><Text class="lab-spring-mono">{{ pct(card.spring.overshoot() - 1) }}</Text></MetadataListItem>
            <MetadataListItem label="At nominal duration"><Text class="lab-spring-mono">{{ pct(card.spring.settle()) }}</Text></MetadataListItem>
            <MetadataListItem label="Stiffness"><Text class="lab-spring-mono">{{ card.spring.stiffness }}</Text></MetadataListItem>
            <MetadataListItem label="Damping"><Text class="lab-spring-mono">{{ card.spring.damping }}</Text></MetadataListItem>
          </MetadataList>
        </MotionLabDemoBody>
      </MotionLabDemoCard>
    </Grid>

    <MotionLabDemoCard title="What the preview actually is" question="An approximation, and it is worth knowing where it stops being one.">
      <template #badges><Badge label="honest about the model" /></template>
      <MotionLabDemoBody>
        <Text color="secondary" class="lab-spring-prose">
          Motion describes a spring as duration and bounce. This lab reproduces that as a damped harmonic oscillator —
          bounce maps to the damping ratio, duration to the settle time — and then samples the curve into a CSS
          <code>linear()</code> easing so a plain transition can play it. Close enough to judge feel, and to argue about
          whether 0.2 belongs in a crisp library.
        </Text>
        <Text color="secondary" class="lab-spring-prose">
          The sampled curve is also the escape hatch: a component that cannot take a JS dependency can still run
          the spring shape from CSS. What it cannot do is interruption. Press the button below twice in quick succession —
          the box retargets from wherever it is, but from a standstill, because a curve has no velocity to carry.
          A real spring integrator does. So the fallback is for shape, and gesture work wants the JS spring.
        </Text>
        <VStack :gap="2" style="width: 100%">
          <MotionLabRunner ref="interrupt" :spring="hatch" interruptible />
          <Button size="sm" variant="secondary" label="Send it back — press twice, fast" :on-click="() => interrupt?.toggle()" />
        </VStack>
        <SegmentedControl label="Which spring to emit" size="sm" :value="escapeHatch" :on-change="value => escapeHatch = value">
          <SegmentedControlItem v-for="spec in SPRINGS" :key="spec.name" :label="spec.name" :value="spec.name" />
        </SegmentedControl>
        <CodeBlock language="css" :title="`${escapeHatch} — CSS fallback, sampled from the spring`"
          has-copy-button is-wrapped :max-height="220" :code="fallbackCode" />
        <Text type="supporting" color="secondary">
          Sampled at 16 points here so it is readable; the mirror emits 64. Overshoot {{ pct(hatchSpring.overshoot() - 1) }},
          which is the part a cubic-bezier cannot express without going out of its 0–1 box.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">Open question: should springs be theme-tunable?</Heading>
      <Text color="secondary" class="lab-spring-prose">
        A theme already retunes the whole duration scale from three numbers — a snappy theme sets
        <code>{fast: 100, medium: 250, ratio: 0.75}</code> and every primitive moves with it. Springs have no such axis,
        so today they are the same everywhere no matter what the theme says. If one theme is meant to feel bouncier
        than another, springs belong in the theme contract alongside the duration scale — and adding them after
        the contract ships is a breaking change to it. This wants deciding before the token work lands, not after.
      </Text>
      <CodeBlock language="ts" title="packages/core/src/theme/expandMotionScale.ts — the axis today, and the question"
        has-copy-button :code="themeAxisCode" />
      <Text type="supporting" color="secondary">
        Springs are defined natively in the mirror rather than parsed out of CSS, since they have no CSS form to parse.
        See <Link :href="motionLabHref('/pages/motion-lab/js-mirror/')">JS token mirror</Link> for the emitted shape and
        <Link :href="motionLabHref('/pages/motion-lab/export/')">Export tuning</Link> for what ships.
      </Text>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.lab-spring-slider { width: 100%; max-width: 540px; }
.lab-spring-mono { font-family: var(--font-family-code); }
.lab-spring-prose { max-width: 72ch; }
</style>
