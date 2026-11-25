<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Grid} from '@syntrofic/core/Grid';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabRunner from './MotionLabRunner.vue';
import MotionEvidenceTable from './MotionEvidenceTable.vue';
import MotionDrawerCutRig from './MotionDrawerCutRig.vue';
import {AUDIT_COUNTS, DURATION_WITHOUT_CURVE, NOOP_TRANSITIONS, TRANSFORM_TRANSITIONS, TRANSITION_ALL} from './__generated__/motionAudit';
import {INSTANT_DWC, LAYOUT_MIXED_TRANSFORMS, LIGHTBOX_SOURCE, LINT_MAP, MULTI_PROPERTY_TRANSFORMS,
  SELECTOR_SOURCE, SINGLE_PROPERTY_TRANSFORMS, SUBSTANTIVE_DWC, SUBSTANTIVE_DWC_COMPONENTS, TIMER_FIX} from './motionBugsData';
import styles from './MotionLab.module.css';

const noop = NOOP_TRANSITIONS[0];
const rowNames = ['Row one', 'Row two', 'Row three'];
const tintPanes = [
  {tone: 'before', label: 'transitionProperty, no duration — reads like motion, does nothing'},
  {tone: 'after', label: 'The same rule with a duration and a curve'},
] as const;
const curvePanes = [
  {tone: 'before', label: 'ease — what these sites actually run'},
  {tone: 'after', label: '--ease-standard — the curve core ships'},
] as const;
const durations = DURATION_WITHOUT_CURVE.map(site => [`${site.file}:${site.line}`, site.decl ?? '',
  site.decl?.includes('0.01s') ? 'Reduced-motion escape — the curve is irrelevant at 10ms' : 'Substantive: a real duration silently taking the CSS default']);
const transforms = MULTI_PROPERTY_TRANSFORMS.map(site => [`${site.file}:${site.line}`, site.decl ?? '']);
const lintRows = LINT_MAP.map(row => [row.finding, row.rule, row.status]);
</script>

<template>
  <MotionLabPageFrame title="Small bugs"
    intro="Four structural findings in the brief. One is real and underplayed, one is a misreading of three components, one is correct code the scanner flags, and one cannot be verified in this app at all."
    decides="Which of the structural findings are real once you look at the code.">
    <template #badges><Badge variant="warning" label="1 of 4 survives as written" /></template>
    <Banner status="warning" title="The three dead no-op transitions are not there">
      <template #description>
        <Text>The brief lists three dead no-op transitions in Selector, ComplexSelector and MultiSelector. All three rules exist, and all three carry a tokenised duration <em>and</em> a tokenised curve. The audit finds exactly one no-op in the whole package — <code>{{ noop?.file }}:{{ noop?.line }}</code> — and it is a deliberate <code>transitionProperty: ‘none’</code> that turns a transition off during a drag. Correct code, flagged by a scanner.</Text>
      </template>
    </Banner>
    <MotionLabDemoCard title="The three that are not dead"
      question="Selector, ComplexSelector and MultiSelector all declare the same rotation rule. Is anything missing from it?">
      <template #badges><Badge variant="success" label="No finding" /></template>
      <MotionLabDemoBody>
        <CodeBlock language="tsx" title="Selector/Selector.tsx:201-214 — identical at ComplexSelector.tsx:154-166 and MultiSelector.tsx:178-191"
          :code="SELECTOR_SOURCE" has-copy-button :max-height="340" />
        <Text type="supporting">Property, duration and curve, all three tokenised, paired with <code>triggerIconOpen</code> which supplies the transform. There is nothing dead here.</Text>
        <Text type="supporting" color="secondary">The misreading is easy to make and the source explains it: the rotation was moved off the layout wrapper and onto the chevron glyph, which receives it through <code>xstyle</code>. Read the wrapper and you see a component that rotates something with no transition anywhere near it. Worth re-checking before it becomes a milestone line item — it is currently costed as three fixes that do not exist.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="The one real no-op is correct"
      :question="`${noop?.file}:${noop?.line} — a transitionProperty with no duration. Bug, or opt-out?`">
      <template #badges><Badge variant="success" label="Working as intended" /></template>
      <MotionLabDemoBody>
        <CodeBlock language="tsx" title="Lightbox/Lightbox.tsx:180-194, applied at :691" :code="LIGHTBOX_SOURCE" has-copy-button :max-height="380" />
        <Text type="supporting">The zoomed image transitions <code>transform</code> over 200ms so a zoom step glides. While the pointer is down, <code>imageDragging</code> replaces that with <code>transitionProperty: ‘none’</code>, so the image tracks the pointer 1:1 instead of easing 200ms behind it. Removing it would make dragging feel like dragging through syrup.</Text>
        <Text type="supporting" color="secondary">The audit is right that the shape is a no-op and wrong that it is a defect. The lint rule needs the exemption written in from the start: <code>none</code> is the only value of <code>transitionProperty</code> that legitimately appears without a duration.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Why the shape is still worth linting"
      question="Both panes declare a transition. Only one of them animates. Which is which, at a glance in review?">
      <template #actions><Badge variant="neutral" label="Hover the rows" /></template>
      <MotionLabComparePanes :panes="tintPanes">
        <template #before>
          <VStack :gap="1" style="width: 100%">
            <div v-for="name in rowNames" :key="name" :class="styles.noopRow"><Text type="supporting">{{ name }}</Text></div>
          </VStack>
        </template>
        <template #after>
          <VStack :gap="1" style="width: 100%">
            <div v-for="name in rowNames" :key="name" :class="styles.tintRow"><Text type="supporting">{{ name }}</Text></div>
          </VStack>
        </template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting" color="secondary">This is the argument for the rule even though the package has one instance and it is exempt: the failure is invisible in review. A reviewer sees the word <code>transition</code> and moves on, and the component ships with a state change that snaps.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard :title="`${AUDIT_COUNTS.durationWithoutCurve} durations with no declared curve`"
      question="A duration with no timing function silently gets the CSS default, which is ease — not --ease-standard. How different are they?">
      <template #badges><Badge variant="warning" label="The largest structural finding" /></template>
      <MotionLabComparePanes :panes="curvePanes">
        <template #before><MotionLabRunner duration-token="--duration-reveal" ease-token="--ease-state" /></template>
        <template #after><MotionLabRunner duration-token="--duration-reveal" ease-token="--ease-standard-today" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting"><code>ease</code> is <code>cubic-bezier(0.25, 0.1, 0.25, 1)</code> — a gentle symmetrical curve. <code>--ease-standard</code> is <code>cubic-bezier(0.24, 1, 0.4, 1)</code>, which leaves immediately and decelerates hard. Every site below is running the first one while its neighbours run the second, and nobody wrote that decision down.</Text>
        <MotionEvidenceTable :columns="['Site', 'Declaration', 'Reading']" :rows="durations" :code-columns="[0, 1]" />
        <Text type="supporting">{{ SUBSTANTIVE_DWC.length }} of the {{ AUDIT_COUNTS.durationWithoutCurve }} are substantive — a real duration silently taking <code>ease</code> — across {{ SUBSTANTIVE_DWC_COMPONENTS.join(', ') }}. Only {{ INSTANT_DWC.length }} is the <code>0.01s</code> escape, where having no curve is the right answer. The brief underplays this finding, and the figure has already moved twice as the scanner improved: read it out of the audit rather than quoting it.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="The drawer exit, cut short"
      question="Slide 410ms, unmount at 250ms. Drag either slider: at what point does an exit stop being an exit?">
      <template #badges><Badge variant="success" label="Resolved before Core" /></template>
      <MotionLabDemoBody>
        <Text type="supporting"><strong>This was the lab failure.</strong> The former implementation hardcoded a <code>250</code>ms close timer while the panel and scrim transitions used <code>--duration-medium</code> (410ms by default). The dialog closed at 61% of its own travel, so the last 160ms of the slide never rendered.</Text>
        <Text type="supporting" color="secondary">Drawer now waits for the actual transform transition and uses a computed-duration backstop in <code>core/Drawer/useDrawerDialogPresence.ts</code>. Theme motion can no longer desynchronize the visual exit from native-host release; the sliders below preserve the original failure as an interactive explanation of why the fix matters.</Text>
      </MotionLabDemoBody>
      <MotionLabDemoBody><MotionDrawerCutRig /></MotionLabDemoBody>
      <MotionLabDemoBody>
        <CodeBlock language="tsx" title="The class of bug, and the two ways out of it" :code="TIMER_FIX" has-copy-button :max-height="420" />
        <Text type="supporting" color="secondary">The bug is not the number 250. It is that two numbers have to agree and only one of them is a token: retune <code>--duration-overlay</code> and the timer keeps its old value, so the cut appears in a diff that never touched the drawer.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="transition: all" :question="`${TRANSITION_ALL.length} sites. Is a rule with nothing to fix worth writing?`">
      <template #badges><Badge variant="success" :label="`${TRANSITION_ALL.length} today`" /></template>
      <MotionLabDemoBody>
        <Text type="supporting">Yes, and it is the cheapest rule in the set. <code>transition: all</code> animates every property that ever changes, including layout properties nobody intended to animate, and it arrives in a codebase one careless line at a time. Core is clean today; the rule keeps it clean and costs one regex.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">The count moved twice, and the brief was right</Heading>
      <Text color="secondary">Every structural number on this page is a scanner output, so what the scanner can see decides what gets scheduled. This section started as a grep run against a generated count that looked too small; the generator has since been fixed twice, and criterion 12’s caseload went from something smaller than the brief’s estimate to something larger than it.</Text>
      <Grid :columns="{minWidth: 300}" :gap="3">
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">A scanner sees shape, not intent</Text>
          <Text type="supporting" color="secondary">The one no-op it reports is the Lightbox drag opt-out above: correct code with the shape of a defect. Every rule the lint gains has to carry its exemptions from the start, or the first thing it produces is work that ends in “working as intended”.</Text>
        </VStack></Card>
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">A grep sees less than a scanner</Text>
          <Text type="supporting" color="secondary">{{ SINGLE_PROPERTY_TRANSFORMS }} of the {{ TRANSFORM_TRANSITIONS.length }} transform transitions declare <code>transform</code> on its own. {{ MULTI_PROPERTY_TRANSFORMS.length }} declare it inside a longer property list, where a search for <code>transitionProperty: ‘transform’</code> never finds them — which is how one repository yields three different counts depending on who counted.</Text>
        </VStack></Card>
      </Grid>
      <Text color="secondary">The multi-property declarations are the interesting half: criterion 12 findings like the rest, and {{ LAYOUT_MIXED_TRANSFORMS.length }} of them criterion 6 findings as well, because they animate a layout property in the same breath as a compositor one.</Text>
      <MotionEvidenceTable :columns="['Site', 'Declaration']" :rows="transforms" :code-columns="[0, 1]" />
      <HStack :gap="2" wrap="wrap">
        <Badge variant="success" :label="`Audit, fixed: ${AUDIT_COUNTS.transformTransitions} sites / ${AUDIT_COUNTS.transformTransitionComponents} components`" />
        <Badge variant="neutral" label="Brief: 20+ components" />
      </HStack>
      <Text type="supporting" color="secondary">This page found the discrepancy by grepping when the generated number looked too small, and the generator has since been fixed twice: once so a value that wraps onto its own line is still read, and once so a rule containing nested per-state objects is still scanned. Both bugs hid matches, and both made the brief look wrong when it was right. The lasting fix is a parser rather than a regex — a StyleX rule is a TypeScript object literal and can be read as one — but the habit matters more than the tool: when a generated count disagrees with someone who has read the code, check the generator first.</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">What would have caught each of these</Heading>
      <MotionEvidenceTable density="balanced" :columns="['Finding', 'Lint rule', 'Caseload today']" :rows="lintRows" />
      <Text type="supporting" color="secondary">Five of the six are mechanical. The sixth — a timer standing in for a transition — is the only one that needs a heuristic, and it is the only one of the six that describes a bug a user would notice.</Text>
    </VStack>
  </MotionLabPageFrame>
</template>
