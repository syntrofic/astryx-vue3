<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {HARDCODED_SITES} from './__generated__/motionAudit';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabCurveEditor from './MotionLabCurveEditor.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabRunner from './MotionLabRunner.vue';
import MotionLabTokenSlider from './MotionLabTokenSlider.vue';
import {parseMs, useMotionLab} from './motionLabStore';
import {motionLabHref} from './motionLabNavigation';
import {CURRENT_EASE, PRIMITIVE_DURATIONS, SEMANTIC_DURATIONS, SEMANTIC_EASES, STAGGERS} from './motionTokens';
import {isNamedCurve} from './spring';

const {rawToken, setToken} = useMotionLab();
const exitSite = HARDCODED_SITES.find(site => site.component === 'BottomSheet' && site.value.startsWith('cubic-bezier'));
const presets = [
  ['ease-out', 'cubic-bezier(0, 0, 0.58, 1)'],
  ['iOS', 'cubic-bezier(0.32, 0.72, 0, 1)'],
  ['expo-out', 'cubic-bezier(0.16, 1, 0.3, 1)'],
] as const;
const panes = [
  {tone: 'before', label: 'Today — --ease-standard for all three'},
  {tone: 'after', label: 'Proposed — the curve names the job'},
] as const;
const jobs = [
  ['Arriving', '--duration-enter', '--ease-entry'],
  ['Leaving', '--duration-exit', '--ease-exit'],
  ['Moving', '--duration-reveal', '--ease-move'],
] as const;
const previewDurations: Record<string, string> = {
  '--ease-linear': '--duration-continuous', '--ease-drawer': '--duration-overlay', '--ease-move': '--duration-reveal',
};
const pairedEases: Record<string, string> = {
  '--duration-exit': '--ease-exit', '--duration-continuous': '--ease-linear',
  '--duration-reveal': '--ease-move', '--duration-overlay': '--ease-drawer',
};
const primitiveRows = PRIMITIVE_DURATIONS.map(([name, ms]) => ({
  name, ms, aliases: SEMANTIC_DURATIONS.filter(duration => duration.primitive === name),
}));

function budget(token: string) {
  const ms = parseMs(rawToken(token));
  const width = `${Math.min(100, ms / 6)}%`;
  if (ms > 500) return {width, tone: 'var(--color-background-error, #d3543f)', note: 'Outside every interface budget'};
  if (ms > 300) return {width, tone: 'var(--color-background-warning, #c98a1f)', note: 'Overlays only above 300ms'};
  return {width, tone: 'var(--color-brand)', note: 'Inside the interface budget'};
}

const exportCode = computed(() => `export const easeDefaults = {
  '--ease-standard': 'cubic-bezier(0.24, 1, 0.4, 1)', // kept, deprecated in docs
${SEMANTIC_EASES.map(({name}) => `  '${name}': ${JSON.stringify(rawToken(name))},`).join('\n')}
} as const;

export const durationDefaults = {
  // the nine primitives stay exactly as they are
  ...
  // semantic layer, aliased so a theme retunes both at once
${SEMANTIC_DURATIONS.map(({name, primitive}) =>
    `  '${name}': ${JSON.stringify(rawToken(name))},${primitive ? ` // ${primitive}` : ''}`).join('\n')}
} as const;`);
</script>

<template>
  <MotionLabPageFrame title="Semantic motion tokens"
    intro="The current scale names sizes. An author choosing between --duration-fast-max and --duration-medium-min is guessing, because neither name says what it is for. The proposal keeps the primitive scale exactly as it is and adds a semantic layer on top, the way colour already works."
    decides="Whether six easings and eight durations are the right vocabulary, and what each value should be.">
    <template #badges><Badge variant="info" label="every control writes a real token" /></template>

    <Banner status="info" title="One curve is doing three jobs">
      <template #description>
        <Text>Core ships exactly one easing token, <code>{{ CURRENT_EASE.name }}: {{ CURRENT_EASE.value }}</code>,
          and it covers entry, exit and state at once. The codebase has already discovered this and worked around
          it locally — with a comment measuring why.
          <template v-if="exitSite">
            <code>{{ exitSite.file }}:{{ exitSite.line }}</code> authors <code>{{ exitSite.value }}</code> by hand for the sheet’s exit.
          </template>
        </Text>
      </template>
    </Banner>

    <MotionLabDemoCard title="The same three jobs, one curve and six"
      question="Watch the exit lane. On the standard curve a leaving surface spends its travel immediately and then coasts, which is right for an arrival and wrong for a departure.">
      <template #badges><Badge variant="neutral" label="run at 4× to judge" /></template>
      <MotionLabComparePanes :panes="panes">
        <template v-for="pane in panes" :key="pane.tone" #[pane.tone]>
          <VStack :gap="2" class="motion-token-full">
            <VStack v-for="[label, duration, ease] in jobs" :key="label" :gap="1" class="motion-token-full">
              <Text type="supporting" color="secondary">{{ label }}<template v-if="pane.tone === 'after'"> — <code>{{ ease }}</code></template></Text>
              <MotionLabRunner :duration-token="duration" :ease-token="pane.tone === 'before' ? '--ease-standard-today' : ease" />
            </VStack>
          </VStack>
        </template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting" color="secondary">
          The sheet needed its own curve because the standard one, measured on device, “put the sheet half off-screen
          in 59ms of a 410ms close and 90% off in 163ms — the travel is over before the eye has followed it”.
          That comment, already in the codebase, is the specification for <code>--ease-exit</code>.
          Promoting it is not a new idea; it is the second time someone has needed it.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">Easing</Heading>
      <Text color="secondary">Drag a control point and every demo in the lab moves with it. Arrow keys nudge; hold shift for a bigger step.</Text>
      <Grid :columns="{minWidth: 420, max: 2}" :gap="4">
        <MotionLabDemoCard v-for="ease in SEMANTIC_EASES" :key="ease.name" :title="ease.name" :question="ease.job">
          <template v-if="isNamedCurve(rawToken(ease.name))" #badges><Badge label="CSS keyword — nothing to tune" /></template>
          <MotionLabDemoBody>
            <MotionLabCurveEditor v-if="!isNamedCurve(rawToken(ease.name))" :value="rawToken(ease.name)"
              :presets="[['reset', ease.value], ...presets]" @change="next => setToken(ease.name, next)" />
            <VStack :gap="1" class="motion-token-full">
              <Text type="supporting" color="secondary">today — <code>--ease-standard</code></Text>
              <MotionLabRunner :duration-token="previewDurations[ease.name] ?? '--duration-enter'" ease-token="--ease-standard-today" />
              <Text type="supporting" color="secondary">proposed — <code>{{ ease.name }}</code></Text>
              <MotionLabRunner :duration-token="previewDurations[ease.name] ?? '--duration-enter'" :ease-token="ease.name" />
            </VStack>
            <Text type="supporting" color="secondary" class="motion-token-job">{{ ease.rationale }}</Text>
            <Text v-if="ease.evidence != null" type="supporting" color="secondary">
              Already in the code: <code style="overflow-wrap: anywhere">{{ ease.evidence }}</code>
            </Text>
          </MotionLabDemoBody>
        </MotionLabDemoCard>
      </Grid>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Duration</Heading>
      <Text color="secondary">Aliases onto the existing primitives, so a theme retunes them for free through the motion scale it already has.</Text>
      <Grid :columns="{minWidth: 380, max: 2}" :gap="4">
        <MotionLabDemoCard v-for="duration in SEMANTIC_DURATIONS" :key="duration.name" :title="duration.name" :question="duration.job">
          <template #badges><Badge :label="duration.primitive?.replace('--duration-', '') ?? 'new'" /></template>
          <MotionLabDemoBody>
            <template v-if="duration.ms > 0">
              <MotionLabRunner :duration-token="duration.name" :ease-token="pairedEases[duration.name] ?? '--ease-entry'" />
              <MotionLabTokenSlider :token="duration.name" />
              <VStack :gap="1" class="motion-token-full">
                <span class="motion-token-meter"><span :style="{width: budget(duration.name).width, backgroundColor: budget(duration.name).tone}" /></span>
                <Text type="supporting" color="secondary">{{ budget(duration.name).note }}</Text>
              </VStack>
              <Text v-if="duration.budget" type="supporting" color="secondary">
                Reference budget {{ duration.budget[0] }}–{{ duration.budget[1] }}ms.
              </Text>
            </template>
            <Text v-if="duration.note != null" type="supporting" color="secondary" class="motion-token-job">{{ duration.note }}</Text>
          </MotionLabDemoBody>
        </MotionLabDemoCard>
      </Grid>
    </VStack>

    <Banner status="warning" title="The slow band is simultaneously unused and too short">
      <template #description>
        <Text>Interface motion should stay under 300ms unless it is an overlay, so <code>--duration-medium-max</code> (550ms)
          and everything above it has no interface use. Meanwhile the components that genuinely need a long loop bypass
          the scale entirely, because it stops at 1300ms: StatusDot runs 2s and Chat 1.5s, both hardcoded. Either extend
          the band or say plainly that ambient motion is a separate concern from interface motion — but the two loops
          cannot be swept onto tokens until one of those happens.</Text>
      </template>
    </Banner>

    <MotionLabDemoCard title="Stagger"
      question="Group entrances want 30–80ms between items. Longer feels slow, and stagger must never block interaction — the last item has to be reachable before it has finished arriving.">
      <MotionLabDemoBody>
        <VStack v-for="[name, , job] in STAGGERS" :key="name" :gap="1" class="motion-token-full">
          <HStack :gap="2" v-align="center">
            <Text class="motion-token-mono">{{ name }}</Text>
            <Text type="supporting" color="secondary">{{ job }}</Text>
          </HStack>
          <MotionLabTokenSlider :token="name" :max="160" :step="5" />
        </VStack>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">The primitive scale, unchanged</Heading>
      <Text color="secondary">Theme-generated and working. Nothing here moves — the semantic layer sits on top, which is what keeps the change non-breaking.</Text>
      <Card :padding="0">
        <Table density="compact">
          <TableHeader><TableRow><TableHeaderCell>Primitive</TableHeaderCell><TableHeaderCell>Value</TableHeaderCell><TableHeaderCell>Semantic alias</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            <TableRow v-for="{name, ms, aliases} in primitiveRows" :key="name">
              <TableCell><Text class="motion-token-mono">{{ name }}</Text></TableCell>
              <TableCell><Text class="motion-token-mono" color="secondary">{{ ms }}ms</Text></TableCell>
              <TableCell>
                <HStack v-if="aliases.length" :gap="1" wrap="wrap">
                  <Badge v-for="alias in aliases" :key="alias.name" variant="success" :label="alias.name" />
                </HStack>
                <Text v-else color="secondary">—</Text>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Where this lands</Heading>
      <Text color="secondary">Not a <code>:root</code> block — core defines its tokens through StyleX, so the proposal is an addition to two existing objects.</Text>
      <CodeBlock language="ts" title="@astryxdesign/core/src/theme/tokens.stylex.ts" has-copy-button :code="exportCode" />
      <Text type="supporting" color="secondary">
        The export page emits this with whatever you have tuned. See <Link :href="motionLabHref('/pages/motion-lab/export/')">Export tuning</Link>.
      </Text>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-token-full { width: 100%; }
.motion-token-mono { font-family: var(--font-family-code); }
.motion-token-job { max-width: 46ch; }
.motion-token-meter { display: block; height: 5px; width: 100%; overflow: hidden; border-radius: 3px; background: var(--color-background-base); }
.motion-token-meter > span { display: block; height: 100%; border-radius: 3px; }
</style>
