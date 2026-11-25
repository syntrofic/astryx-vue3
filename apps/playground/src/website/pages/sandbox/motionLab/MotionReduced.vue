<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Grid} from '@syntrofic/core/Grid';
import {Heading, Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionEvidenceTable from './MotionEvidenceTable.vue';
import MotionLoopRig from './MotionLoopRig.vue';
import MotionTintRig from './MotionTintRig.vue';
import {useMotionLab} from './motionLabStore';
import {motionLabHref} from './motionLabNavigation';
import {AUDIT_COUNTS} from './__generated__/motionAudit';
import {BRIEF_FIGURE, CSS_RULE, HOOK, INSTANT_ESCAPES, POLICIES, WORKLIST} from './reducedMotionData';
import {GUIDANCE_CONFLICTS, PUBLISHED_PAGE_URL} from './publishedGuidance';

const {compare, reducedMotion} = useMotionLab();
const modeLabel = {off: 'Off', degrade: 'Degrade', delete: 'Delete'} as const;
const conflict = GUIDANCE_CONFLICTS.find(item => item.id === 'reduced-motion-delete');
const worklist = WORKLIST.map(([component, files]) => [component, files.length, files.join('  ·  ')]);
const escapes = INSTANT_ESCAPES.map(site => [`${site.file}:${site.line}`, site.component, site.prop]);
const loops = [
  ['today', 'Today — loops slow to 3s'],
  ['delete', 'Delete — the published answer'],
  ['degrade', 'Degrade — the proposed answer'],
] as const;
const tints = [
  ['before', 'Hardcoded 150ms'], ['after', 'Tokenised --duration-state'], ['none', 'No transition'],
] as const;
const visibleLoops = computed(() => loops.filter(([policy]) =>
  compare.value === 'both' || policy === 'delete' || (compare.value === 'before' ? policy === 'today' : policy === 'degrade')));
const visibleTints = computed(() => tints.filter(([mode]) =>
  compare.value === 'both' || mode === 'none' || mode === compare.value));
</script>

<template>
  <MotionLabPageFrame title="Reduced motion"
    intro="Degrade or delete. Everything else in the sweep is blocked on this answer, because the branch gets written once per file and there are 36 of them."
    decides="Degrade or delete. The decision the 36-file sweep is waiting on.">
    <template #badges>
      <Badge variant="error" label="Criterion 10 — Blocker" />
      <Badge variant="warning" :label="`Rail: ${modeLabel[reducedMotion]}`" />
    </template>

    <Banner status="info" title="Use the Reduced motion switch in the rail above">
      <template #description>
        <Text>It is the page’s primary control, not a caption: it drives the real policy for every demo in the lab, on this page and every other one. Set it to <strong>Delete</strong>, then <strong>Degrade</strong>, and watch the same components under each. Right now it is set to <strong>{{ modeLabel[reducedMotion] }}</strong>.</Text>
      </template>
    </Banner>

    <VStack :gap="3">
      <Heading :level="2">The sweep’s worklist</Heading>
      <Text color="secondary">{{ AUDIT_COUNTS.filesWithoutReducedMotion }} of {{ AUDIT_COUNTS.animatedFiles }} animated files have no <code>prefers-reduced-motion</code> branch at all — measured against the installed package in the upstream snapshot. The brief says {{ BRIEF_FIGURE }}. The worklist below names the files.</Text>
      <MotionEvidenceTable :columns="['Component', 'Files', 'Paths']" :rows="worklist" :code-columns="[1, 2]" />
      <Text type="supporting" color="secondary">{{ WORKLIST[0]?.[0] }} carries {{ WORKLIST[0]?.[1].length }} of them and {{ WORKLIST[1]?.[0] }} {{ WORKLIST[1]?.[1].length }}, so two components are more than a quarter of the sweep. Both are also the components where a wrong answer is most visible.</Text>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Degrade or delete</Heading>
      <MotionEvidenceTable density="balanced" :columns="['Policy', 'What survives', 'For', 'Against']"
        :rows="POLICIES.map(row => [row.policy + ' — ' + row.status, row.survives, row.forIt, row.againstIt])" />
      <Card v-if="conflict" :padding="4">
        <VStack :gap="2">
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Text weight="semibold">This is a change of published policy, not a bug fix</Text>
            <Badge variant="error" label="Reversal" />
          </HStack>
          <Text type="supporting" color="secondary" class="motion-reduced__quote">“{{ conflict.published }}” — {{ conflict.section }}, published today</Text>
          <Text type="supporting">{{ conflict.reading }}</Text>
          <Text type="supporting" color="secondary">{{ conflict.resolution }}</Text>
          <Text type="supporting" color="secondary">
            <Link :href="motionLabHref('/pages/motion-lab/published/')">The conflicts, side by side</Link>
            · <Link :href="PUBLISHED_PAGE_URL" target="_blank" rel="noopener noreferrer">the published page</Link>
          </Text>
        </VStack>
      </Card>
    </VStack>

    <Card :padding="4">
      <VStack :gap="3">
        <Heading :level="2">The three policies, running</Heading>
        <Text color="secondary">A spinner, a pulse and an indeterminate bar under each answer. Which of these still tells you the system is working?</Text>
        <Grid :columns="{minWidth: 200}" :gap="3">
          <div v-for="[policy, label] in visibleLoops" :key="policy" class="motion-reduced__pane">
            <Text weight="semibold">{{ label }}</Text>
            <MotionLoopRig :policy="policy" />
          </div>
        </Grid>
        <Text type="supporting" color="secondary">Slowing a loop is the one answer nobody is arguing for and the one the code does today. Between the other two, the question is not whether the spinner keeps spinning — it does not, either way — but whether anything replaces it.</Text>
      </VStack>
    </Card>

    <Card :padding="4">
      <VStack :gap="3">
        <Heading :level="2">Hover the rows, then flip the rail</Heading>
        <Text color="secondary">The tint is state feedback that happens to be implemented as a transition. Does the policy take the feedback or only the fade?</Text>
        <Grid :columns="{minWidth: 240}" :gap="3">
          <div v-for="[mode, label] in visibleTints" :key="mode" class="motion-reduced__pane">
            <Text weight="semibold">{{ label }}</Text>
            <MotionTintRig :mode="mode" />
          </div>
        </Grid>
        <Text type="supporting">Set the rail to <strong>Degrade</strong> and hover: movement stops across the lab and the tokenised rows keep their fade. Colour is not movement, and this tint is exactly the feedback degrade exists to preserve.</Text>
        <Text type="supporting" color="secondary">The left pane hardcodes 150ms, so it fades identically under every policy. A literal cannot be reached by a switch, a media query or a sweep.</Text>
        <Text type="supporting" color="secondary"><strong>Try it:</strong> on <strong>Degrade</strong> the tokenised pane keeps its tint. On <strong>Delete</strong> the tint snaps. With the device set to reduce motion, the tokenised pane changes at once on every rail setting (design:reduced-motion DR3).</Text>
      </VStack>
    </Card>

    <VStack :gap="3">
      <Heading :level="2">The <code>0.01s</code> finding</Heading>
      <Text color="secondary">{{ INSTANT_ESCAPES.length }} of the {{ AUDIT_COUNTS.hardcodedTotal }} hardcoded values are <code>0.01s</code>, and every one is a reduced-motion escape in BottomSheet, DateInput or MobileNav. A zero duration fires no <code>transitionend</code>, so anything sequencing off that event — an unmount, a focus return, a scroll lock release — never runs.</Text>
      <MotionEvidenceTable :columns="['Site', 'Component', 'Property']" :rows="escapes" :code-columns="[0, 2]" />
      <Grid :columns="{minWidth: 300}" :gap="3">
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold"><code>--duration-instant</code> cannot be assumed to be 0</Text>
          <Text type="supporting" color="secondary">Ship it as <code>0.01ms</code> and every existing sequencing path keeps working, at a cost no user can perceive. Ship it as <code>0</code> and these ten sites have to be rewritten to await something else in the same change.</Text>
        </VStack></Card>
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">Decide it before the sweep, not during</Text>
          <Text type="supporting" color="secondary">The sweep rewrites these ten lines whichever way the token goes. Deciding halfway through means two idioms in the codebase and a lint rule that cannot tell which one it is looking at.</Text>
        </VStack></Card>
      </Grid>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">The rule, as code</Heading>
      <Text color="secondary">Movement is a multiplier so the policy lands in one place. Loops stop rather than slow, hover motion is gated on a fine pointer, and the attribute branch lets an app enforce its own reduced-motion setting.</Text>
      <CodeBlock language="css" title="The degrade branch" :code="CSS_RULE" has-copy-button :max-height="420" />
      <CodeBlock language="tsx" title="useReducedMotion() — the JS half of the same policy" :code="HOOK" has-copy-button :max-height="420" />
      <Text type="supporting" color="secondary">Both halves ship together or the system disagrees with itself: a chart that animates while the interface around it has stopped is worse than either policy applied consistently.</Text>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-reduced__pane { min-width: 0; display: grid; align-content: start; gap: var(--spacing-3); padding: var(--spacing-4); border: 1px solid var(--color-border); border-radius: var(--radius-container); }
.motion-reduced__quote { max-width: 64ch; border-inline-start: 2px solid var(--color-border); padding-inline-start: 12px; }
</style>
