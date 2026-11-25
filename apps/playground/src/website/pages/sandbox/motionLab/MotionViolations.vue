<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabTokenSlider from './MotionLabTokenSlider.vue';
import {motionLabHref} from './motionLabNavigation';
import MotionLoopRig from './MotionLoopRig.vue';
import MotionTintRig from './MotionTintRig.vue';
import {AUDIT_COUNTS, HARDCODED_BY_COMPONENT, HARDCODED_SITES, LITERAL_VALUES, type HardcodedSite} from './__generated__/motionAudit';

/**
 * What each literal should become. Grouped by the shape of the decision rather
 * than by component, because the sweep is only mechanical for two of these
 * four groups — the other two need an answer first.
 */
type Family = {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
  readonly token: string;
  readonly matches: (site: HardcodedSite) => boolean;
  readonly mechanical: boolean;
  readonly blockedBy?: string;
};

const FAMILIES: ReadonlyArray<Family> = [
  {
    id: 'instant',
    title: 'Reduced-motion escapes',
    blurb:
      'Every one of these is the same idiom: collapse a transition to nothing when the user has asked for less motion. It is not sloppiness, and it is not safe to sweep blind — a zero duration fires no transitionend, so anything sequencing off that event breaks. The 0.01s spelling exists to keep the event.',
    token: '--duration-instant',
    matches: s => s.ms != null && s.ms <= 10,
    mechanical: false,
    blockedBy:
      'Decide whether --duration-instant is 0 or 0.01ms before sweeping any of these.',
  },
  {
    id: 'table',
    title: 'Table interaction tint',
    blurb:
      'Ten sites across columnResize, groupedRows, rowExpansion, stickyColumns and tree: seven 150ms durations and three bare `ease` curves, several of them the two halves of one `transition` shorthand. This resolves an open question in the brief — its "nine hardcoded values in Table" and its "six hardcoded 150ms values in Table tree" are the same set counted twice, not fifteen sites. 150ms and the token\u2019s 175ms are near-indistinguishable at 1×, so what this family buys is the lint rule, not a visual change.',
    token: '--duration-state',
    matches: s => s.component === 'Table',
    mechanical: true,
  },
  {
    id: 'loops',
    title: 'Ambient loops',
    blurb:
      'StatusDot at 2s and Chat at 1.5s, both outside a scale that stops at 1300ms. They did not bypass the tokens by accident — there is no token that reaches. This group cannot be swept until the slow band is extended or ambient motion is declared a separate concern.',
    token: '--duration-continuous (does not reach)',
    matches: s => s.ms != null && s.ms >= 1000,
    mechanical: false,
    blockedBy: 'Needs the ambient-band decision.',
  },
  {
    id: 'curves',
    title: 'Curves authored by hand',
    blurb:
      'Mostly linear, and mostly correct: a progress bar and a scroll-driven wheel should be linear. The exception is the sheet exit, which authors a full cubic-bezier with a comment measuring why the standard curve fails. That comment is the specification for --ease-exit.',
    token: '--ease-linear / --ease-exit / --ease-state',
    matches: s => s.kind === 'easing',
    mechanical: true,
  },
];

function familyOf(site: HardcodedSite): Family | undefined {
  return FAMILIES.find(f => f.matches(site));
}

function tokenFor(site: HardcodedSite): string {
  if (site.kind === 'easing') {
    if (site.value === 'linear') {
      return '--ease-linear';
    }
    if (site.value.startsWith('cubic-bezier')) {
      return '--ease-exit';
    }
    return '--ease-state';
  }
  if (site.ms == null) {
    return '--duration-state';
  }
  if (site.ms <= 10) {
    return '--duration-instant';
  }
  if (site.ms >= 1000) {
    return 'no token reaches';
  }
  if (site.ms <= 160) {
    return '--duration-state';
  }
  return '--duration-enter';
}

const families = FAMILIES.map(family => ({
  ...family, sites: HARDCODED_SITES.filter(site => familyOf(site)?.id === family.id),
}));
const countIn = (id: string) => families.find(family => family.id === id)?.sites.length ?? 0;
const stats = [
  [AUDIT_COUNTS.hardcodedTotal, 'Hardcoded sites', 'measured against core@0.5.0'],
  [AUDIT_COUNTS.hardcodedDuration, 'Durations and delays', ''],
  [AUDIT_COUNTS.hardcodedEasing, 'Curves', ''],
  [AUDIT_COUNTS.durationWithoutCurve, 'Durations with no curve', 'silently taking the CSS default'],
] as const;
const tintPanes = [
  {tone: 'before', label: 'Today — 150ms, default curve'},
  {tone: 'after', label: 'Proposed — --duration-state, --ease-state'},
  {tone: 'neutral', label: 'No transition'},
] as const;
const loopPanes = [
  {tone: 'before', label: 'Today — hardcoded, outside the scale'},
  {tone: 'neutral', label: 'Stopped'},
] as const;
const kinds = [['all', 'All'], ['duration', 'Durations'], ['easing', 'Curves']] as const;
const kind = ref<string>('all');
const query = ref('');
const rows = computed(() => {
  const q = query.value.toLowerCase();
  return HARDCODED_SITES.filter(site =>
    (kind.value === 'all' || site.kind === kind.value) &&
    (q.trim() === '' || [site.component, site.file, site.value, site.prop].some(value => value.toLowerCase().includes(q))),
  );
});
const summaries = [
  {title: 'Literals in use', heading: 'Value', mono: true, rows: LITERAL_VALUES},
  {title: 'By component', heading: 'Component', mono: false, rows: HARDCODED_BY_COMPONENT},
] as const;
const sweep = [
  ['1. Land the semantic tokens as aliases', 'Nothing to migrate to until they exist, and aliasing means nothing shifts perceptually while the sweep runs.'],
  ['2. Add the lint rules in warn mode', 'Produces the real inventory continuously, so this page stops being a snapshot.'],
  ['3. Answer the two blocked families', 'Whether --duration-instant is 0 or 0.01ms, and whether the slow band grows an ambient tier.'],
  ['4. Sweep', 'Mechanical once the tokens and the answers both exist.'],
  ['5. Flip lint to error', 'Only once the count is zero, or the remainder is explicitly allowlisted.'],
] as const;
</script>

<template>
  <MotionLabPageFrame title="Hardcoded durations and curves"
    intro="The token linter polices type, spacing, radius and colour. It has no entry for duration or easing, which is a complete explanation for every site below. Adding those entries turns rubric criterion 3 from a review question into a build failure."
    decides="What each hardcoded site becomes, and whether the swap is visible at all.">
    <template #badges><Badge variant="error" :label="`${AUDIT_COUNTS.hardcodedTotal} measured`" /></template>
    <Banner status="warning" :title="`The brief says 28. The measured number is ${AUDIT_COUNTS.hardcodedTotal}.`">
      <template #description>
        <Text>Higher, not lower — so the sweep is bigger than budgeted. More importantly, the extra is not more of the same:
          {{ countIn('instant') }} of them are one reduced-motion idiom that needs a decision before it can be touched,
          and {{ countIn('loops') }} are ambient loops that no token currently reaches. Two of the four families below are
          mechanical; the other two are blocked on answers, and together they are {{ countIn('instant') + countIn('loops') }}
          of the {{ AUDIT_COUNTS.hardcodedTotal }}.</Text>
      </template>
    </Banner>

    <Grid :columns="{minWidth: 220}" :gap="3">
      <Card v-for="[value, label, detail] in stats" :key="label" :padding="4">
        <VStack :gap="0.5">
          <span class="motion-violation-stat">{{ value }}</span>
          <Text type="supporting">{{ label }}</Text>
          <Text v-if="detail" type="supporting" color="secondary">{{ detail }}</Text>
        </VStack>
      </Card>
    </Grid>

    <VStack :gap="3">
      <Heading :level="2">Four families, two of them blocked</Heading>
      <MotionLabDemoCard v-for="family in families" :key="family.id" :title="family.title" :question="family.blurb">
        <template #badges>
          <HStack :gap="1">
            <Badge :label="`${family.sites.length} sites`" />
            <Badge :variant="family.mechanical ? 'success' : 'warning'" :label="family.mechanical ? 'mechanical' : 'blocked'" />
          </HStack>
        </template>
        <MotionLabComparePanes v-if="family.id === 'table'" :panes="tintPanes">
          <template #before><MotionTintRig mode="before" /></template>
          <template #after><MotionTintRig mode="after" /></template>
          <template #neutral><MotionTintRig mode="none" /></template>
        </MotionLabComparePanes>
        <MotionLabComparePanes v-if="family.id === 'loops'" :panes="loopPanes">
          <template #before><MotionLoopRig policy="today" /></template>
          <template #neutral><MotionLoopRig policy="degrade" /></template>
        </MotionLabComparePanes>
        <MotionLabDemoBody>
          <template v-if="family.id === 'table'">
            <MotionLabTokenSlider token="--duration-state" label="state" :max="400" />
            <Text type="supporting" color="secondary">
              Put the rail on 4× or 8× if you want to see the difference between 150 and 175 at all. That it is hard to
              see at 1× is the honest finding, and it is the argument for treating this family as a lint fix rather than a
              design change. With the device set to reduce motion, the tokenised pane changes at once at any speed.
            </Text>
          </template>
          <Text v-if="family.blockedBy" type="supporting" class="motion-violation-bad">Blocked: {{ family.blockedBy }}</Text>
          <HStack :gap="2" wrap="wrap">
            <Text v-for="(site, index) in family.sites.slice(0, 6)" :key="`${site.file}:${site.line}:${index}`"
              class="motion-violation-mono" color="secondary">{{ site.file }}:{{ site.line }}</Text>
            <Text v-if="family.sites.length > 6" type="supporting" color="secondary">
              +{{ family.sites.length - 6 }} more in the table below
            </Text>
          </HStack>
        </MotionLabDemoBody>
      </MotionLabDemoCard>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Every site</Heading>
      <HStack :gap="2" v-align="center" wrap="wrap">
        <div class="motion-violation-search">
          <TextInput label="Filter sites" is-label-hidden placeholder="Filter by component, file or value…"
            :value="query" :on-change="value => query = value" />
        </div>
        <SegmentedControl label="Kind" size="sm" :value="kind" :on-change="value => kind = value">
          <SegmentedControlItem v-for="[value, label] in kinds" :key="value" :value="value" :label="label" />
        </SegmentedControl>
        <Text type="supporting" color="secondary">{{ rows.length }} of {{ HARDCODED_SITES.length }}</Text>
      </HStack>
      <Card :padding="0">
        <div class="motion-violation-scroll">
          <Table density="compact">
            <TableHeader><TableRow>
              <TableHeaderCell>Component</TableHeaderCell><TableHeaderCell>Site</TableHeaderCell>
              <TableHeaderCell>Property</TableHeaderCell><TableHeaderCell>Today</TableHeaderCell><TableHeaderCell>Becomes</TableHeaderCell>
            </TableRow></TableHeader>
            <TableBody>
              <TableRow v-for="(site, index) in rows" :key="`${site.file}:${site.line}:${site.prop}:${site.value}:${index}`">
                <TableCell><Text weight="semibold">{{ site.component }}</Text></TableCell>
                <TableCell><Text class="motion-violation-mono" color="secondary">{{ site.file }}:{{ site.line }}</Text></TableCell>
                <TableCell><Text class="motion-violation-mono" color="secondary">{{ site.prop }}</Text></TableCell>
                <TableCell><Text class="motion-violation-mono motion-violation-bad">{{ site.value }}</Text></TableCell>
                <TableCell><Text class="motion-violation-mono motion-violation-good">{{ tokenFor(site) }}</Text></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Card>
    </VStack>

    <Grid :columns="{minWidth: 320}" :gap="3">
      <Card v-for="summary in summaries" :key="summary.title" :padding="4">
        <VStack :gap="2">
          <Heading :level="3">{{ summary.title }}</Heading>
          <Table density="compact">
            <TableHeader><TableRow><TableHeaderCell>{{ summary.heading }}</TableHeaderCell><TableHeaderCell>Sites</TableHeaderCell></TableRow></TableHeader>
            <TableBody>
              <TableRow v-for="[name, count] in summary.rows" :key="name">
                <TableCell><Text :class="{'motion-violation-mono': summary.mono}">{{ name }}</Text></TableCell>
                <TableCell><Text>{{ count }}</Text></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </VStack>
      </Card>
    </Grid>

    <VStack :gap="3">
      <Heading :level="2">Sweep order</Heading>
      <Card :padding="0">
        <Table density="balanced">
          <TableHeader><TableRow><TableHeaderCell>Step</TableHeaderCell><TableHeaderCell>Why this order</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            <TableRow v-for="[step, why] in sweep" :key="step">
              <TableCell><Text weight="semibold">{{ step }}</Text></TableCell>
              <TableCell><Text color="secondary">{{ why }}</Text></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      <Text type="supporting" color="secondary">
        The rule stub is on <Link :href="motionLabHref('/pages/motion-lab/export/')">Export tuning</Link>.
        The reduced-motion decision that blocks family one is on
        <Link :href="motionLabHref('/pages/motion-lab/reduced-motion/')">Reduced motion</Link>.
      </Text>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-violation-stat { font-size: 24px; font-weight: 650; letter-spacing: -0.02em; }
.motion-violation-mono { font-family: var(--font-family-code); font-size: 12px; }
.motion-violation-bad { color: var(--color-text-error, #d3543f); }
.motion-violation-good { color: var(--color-text-success, #2f7d52); }
.motion-violation-search { max-width: 280px; width: 100%; }
.motion-violation-scroll { max-height: 560px; overflow: auto; width: 100%; }
</style>
