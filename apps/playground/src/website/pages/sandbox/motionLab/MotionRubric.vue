<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Heading, Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionEvidenceTable from './MotionEvidenceTable.vue';
import MotionRubricRig from './MotionRubricRig.vue';
import {useMotionLab} from './motionLabStore';
import {motionLabHref} from './motionLabNavigation';
import {AUDIT_COUNTS, HARDCODED_SITES, TRANSFORM_TRANSITIONS} from './__generated__/motionAudit';
import {INSTANT_ESCAPES, WORKLIST} from './reducedMotionData';
import {AUTOMATABLE_LABEL, GRANDFATHERING, MISSING_PRINCIPLE, PASS_BAR, RUBRIC_CRITERIA, SEVERITY_LABEL, SEVERITY_RULES} from './rubric';
import {COST_EVIDENCE, COST_LABEL, COST_RULE, COST_SUMMARY, LOOP_INVENTORY} from './motionCost';

const {compare} = useMotionLab();
const severityVariant = {blocker: 'error', 'should-fix': 'warning', polish: 'neutral'} as const;
const automatableVariant = {yes: 'success', partly: 'info', no: 'neutral'} as const;
const mechanical = RUBRIC_CRITERIA.filter(criterion => criterion.automatable === 'yes');
const blockers = RUBRIC_CRITERIA.filter(criterion => criterion.severity === 'blocker');
const reversals = RUBRIC_CRITERIA.filter(criterion => criterion.guidance === 'reversal');
const literals = [
  'Table/plugins/columnResize/useTableColumnResize.tsx', 'BottomSheet/BottomSheetPanel.tsx',
  'StatusDot/StatusDot.tsx', 'Chat/ChatMessageMetadata.tsx', 'hooks/useKeyboardHint.tsx', 'Button/Button.tsx',
].flatMap(file => {
  const site = HARDCODED_SITES.find(item => item.file === file);
  return site ? [[`${site.file}:${site.line}`, site.prop, site.value]] : [];
});
const tableTints = HARDCODED_SITES.filter(site => site.component === 'Table' && site.value === '150ms').length;
const transformRows = TRANSFORM_TRANSITIONS.slice(0, 6).map(site => [`${site.file}:${site.line}`, site.decl ?? '']);
const rigs: Record<string, readonly (readonly [side: 'before' | 'after' | 'other', label: string])[]> = {
  frequency: [['before', 'Fails — a tick that draws itself, on a control used forty times in a form'], ['after', 'Passes — instant, because this is a 100+/day interaction']],
  semantic: [['before', 'Fails — exit duration on the entry curve'], ['after', 'Passes — exit duration on the exit curve']],
  budget: [['after', '--duration-enter']],
  compositor: [['before', 'Fails — animates top and height'], ['after', 'Passes — transform only']],
  presence: [['before', 'Fails the criterion — and follows the published page'], ['after', 'Passes — exit retraces the entry, faster']],
  origin: [['before', 'Fails — scale(0)'], ['other', 'Half right — 0.94, wrong origin'], ['after', 'Passes — anchored to the trigger']],
  interruptible: [['before', 'Fails — a keyframe restarts from zero'], ['after', 'Passes — a transition retargets']],
  'reduced-motion': [['before', 'Today — loops slow to 3s'], ['other', 'Delete — what the published page says'], ['after', 'Degrade — what the criterion says']],
  library: [['before', 'Fails — transition on transform'], ['after', 'Passes — press on the scale property']],
};
function visibleRigs(criterion: string) {
  const panes = rigs[criterion] ?? [];
  const filtered = panes.filter(([side]) => compare.value === 'both' || side === 'other' || side === compare.value);
  return filtered.length ? filtered : panes;
}
</script>

<template>
  <MotionLabPageFrame title="Rubric bench"
    intro="Twelve criteria, each with a pass and a fail you can watch. Astryx already gates lab-to-core promotion on an accessibility checklist; motion works the same way or it does not work at all — published, graded per component, tracked."
    decides="Whether each criterion is checkable, and what a pass and a fail look like.">
    <template #badges><Badge variant="info" :label="`${RUBRIC_CRITERIA.length} criteria`" /></template>
    <Banner status="warning" title="The brief says ten graded criteria. Its own table has twelve.">
      <template #description>
        <Text>Twelve is what the table describes and twelve is what is graded here. Fix the number in Deliverables before publication. Criteria {{ reversals.map(c => c.n).join(' and ') }} reverse guidance the published Motion page gives today, so the rubric cannot gate on either until that page is rewritten.</Text>
      </template>
      <template #end-content><Link :href="motionLabHref('/pages/motion-lab/published/')">The conflicts</Link></template>
    </Banner>

    <VStack :gap="3">
      <Heading :level="2">How it grades</Heading>
      <Text color="secondary">{{ PASS_BAR }}</Text>
      <MotionEvidenceTable density="balanced" :columns="['Severity', 'What it means', 'Effect on the gate']"
        :rows="SEVERITY_RULES.map(row => [SEVERITY_LABEL[row.severity], row.meaning, row.gate])" />
      <Text type="supporting" color="secondary">Blockers: {{ blockers.length }} of {{ RUBRIC_CRITERIA.length }}. Mechanical today: {{ mechanical.length }}. A component with two open should-fix items still passes; a third stops it.</Text>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">The thirteen</Heading>
      <Card v-for="criterion in RUBRIC_CRITERIA" :key="criterion.id" :padding="4">
        <VStack :gap="3">
          <Heading :level="3">{{ criterion.n }}. {{ criterion.title }}</Heading>
          <Text color="secondary">{{ criterion.rule }}</Text>
          <HStack :gap="2" wrap="wrap">
            <Badge :variant="severityVariant[criterion.severity]" :label="SEVERITY_LABEL[criterion.severity]" />
            <Badge :variant="automatableVariant[criterion.automatable]" :label="AUTOMATABLE_LABEL[criterion.automatable]" />
            <Badge v-if="criterion.guidance === 'reversal'" variant="error" label="Reversal" />
            <Badge v-else-if="criterion.guidance === 'overreach'" variant="warning" label="Overreach" />
            <Badge v-else-if="criterion.guidance === 'aligned'" variant="success" label="Aligned" />
          </HStack>

          <Grid v-if="rigs[criterion.id]" :columns="{minWidth: 200}" :gap="3">
            <div v-for="[side, label] in visibleRigs(criterion.id)" :key="side" class="rubric__pane">
              <Text weight="semibold">{{ label }}</Text>
              <MotionRubricRig :criterion="criterion.id" :side="side" />
            </div>
          </Grid>
          <Grid :columns="{minWidth: 240}" :gap="3">
            <VStack :gap="1" class="rubric__verdict rubric__verdict--pass">
              <Text weight="semibold">Passes</Text><Text type="supporting">{{ criterion.pass }}</Text>
            </VStack>
            <VStack :gap="1" class="rubric__verdict rubric__verdict--fail">
              <Text weight="semibold">Fails</Text><Text type="supporting">{{ criterion.fail }}</Text>
            </VStack>
          </Grid>
          <Text type="supporting" color="secondary"><strong>What checks it:</strong> {{ criterion.check }} {{ criterion.severityNote }}</Text>
          <Text v-if="criterion.evidence" type="supporting" color="secondary"><strong>Measured:</strong> {{ criterion.evidence }}</Text>
          <Text v-if="criterion.contradictionNote" type="supporting" color="secondary"><strong>Pulls against criterion {{ criterion.contradicts }}:</strong> {{ criterion.contradictionNote }}</Text>
          <Text v-if="criterion.guidanceNote" type="supporting" color="secondary">{{ criterion.guidanceNote }} <Link :href="motionLabHref('/pages/motion-lab/published/')">Published guidance</Link></Text>
        </VStack>
      </Card>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">What the rubric would have caught</Heading>
      <Text color="secondary">Measured against <code>@astryxdesign/core</code> by the upstream audit script. These are the rows a reviewer would have been handed on the day the component landed.</Text>
      <Card :padding="4"><VStack :gap="3">
        <Heading :level="3">Criterion 6 — compositor-only</Heading>
        <Text color="secondary">{{ AUDIT_COUNTS.transformTransitions }} transform transitions across {{ AUDIT_COUNTS.transformTransitionComponents }} components. Every one of them is also a criterion-12 finding.</Text>
        <MotionEvidenceTable :columns="['Site', 'Declaration']" :rows="transformRows" :code-columns="[0, 1]" />
        <Text type="supporting" color="secondary">{{ TRANSFORM_TRANSITIONS.filter(site => site.decl?.includes(',') === true).length }} of these declare <code>transform</code> inside a longer property list. <Link :href="motionLabHref('/pages/motion-lab/bugs/')">The bugs page has the whole list</Link>.</Text>
      </VStack></Card>
      <Card :padding="4"><VStack :gap="3">
        <Heading :level="3">Criterion 10 — reduced motion</Heading>
        <Text color="secondary">{{ AUDIT_COUNTS.filesWithoutReducedMotion }} of {{ AUDIT_COUNTS.animatedFiles }} animated files have no reduced-motion branch. This is the sweep.</Text>
        <MotionEvidenceTable :columns="['Component', 'Files with no branch']" :rows="WORKLIST.slice(0, 6).map(([component, files]) => [component, files.length])" :code-columns="[1]" />
        <Text type="supporting" color="secondary">Table alone accounts for {{ WORKLIST[0]?.[1].length }} of the {{ AUDIT_COUNTS.filesWithoutReducedMotion }}. <Link :href="motionLabHref('/pages/motion-lab/reduced-motion/')">The full worklist is on the reduced-motion page</Link>.</Text>
      </VStack></Card>
      <Card :padding="4"><VStack :gap="3">
        <Heading :level="3">Criterion 3 — token fidelity</Heading>
        <Text color="secondary">{{ AUDIT_COUNTS.hardcodedTotal }} hardcoded values: {{ AUDIT_COUNTS.hardcodedDuration }} durations, {{ AUDIT_COUNTS.hardcodedEasing }} curves. The brief budgeted for 28.</Text>
        <MotionEvidenceTable :columns="['Site', 'Property', 'Value']" :rows="literals" :code-columns="[0, 1, 2]" />
        <Text type="supporting" color="secondary">{{ INSTANT_ESCAPES.length }} are the <code>0.01s</code> reduced-motion escape and {{ tableTints }} are the same 150ms tint in Table. The rubric would have caught every one at review time.</Text>
      </VStack></Card>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Automatable?</Heading>
      <Text color="secondary">{{ mechanical.length }} of {{ RUBRIC_CRITERIA.length }} are mechanical today — {{ mechanical.map(c => c.n).join(', ') }}. Five more can be narrowed by lint to a question a reviewer answers in one line. Three are judgement and always will be.</Text>
      <MotionEvidenceTable :columns="['#', 'Criterion', 'Automatable', 'What checks it']"
        :rows="RUBRIC_CRITERIA.map(criterion => [criterion.n, criterion.title, AUTOMATABLE_LABEL[criterion.automatable], criterion.check])" :code-columns="[0]" />

      <Heading :level="2">Grandfathering</Heading>
      <Text color="secondary">The rubric is worth nothing if it fails 48 animating components on the day it lands, and worth nothing if it never fails anything. This is the split.</Text>
      <MotionEvidenceTable density="balanced" :columns="['Situation', 'Rule', 'Why']" :rows="GRANDFATHERING.map(row => [row.situation, row.rule, row.why])" />

      <Heading :level="2">Every loop in the system, and what it costs</Heading>
      <Text color="secondary">{{ COST_SUMMARY }}</Text>
      <Banner status="info" title="Why a loop gets its own criterion">
        <template #description><VStack :gap="2"><Text>{{ COST_RULE }}</Text><Text type="supporting" color="secondary">{{ COST_EVIDENCE }}</Text></VStack></template>
      </Banner>
      <MotionEvidenceTable density="balanced" :columns="['Loop', 'Animates', 'Contained', 'Reduced-motion arm', 'Idle cost']"
        :rows="LOOP_INVENTORY.map(loop => [`${loop.component} — ${loop.file}. ${loop.note}`, loop.animates, loop.contained ? 'yes' : 'no', loop.hasReducedMotionArm ? 'yes' : 'no', COST_LABEL[loop.cost]])" />

      <Heading :level="2">A principle the rubric drops</Heading>
      <Card :padding="4"><VStack :gap="2">
        <HStack :gap="2" v-align="center" wrap="wrap"><Text weight="semibold">{{ MISSING_PRINCIPLE.title }}</Text><Badge variant="warning" label="Published, ungraded" /></HStack>
        <Text type="supporting" color="secondary" class="rubric__verdict">“{{ MISSING_PRINCIPLE.published }}”</Text>
        <Text type="supporting">{{ MISSING_PRINCIPLE.gap }}</Text>
        <Text type="supporting" color="secondary">{{ MISSING_PRINCIPLE.measuredAgainst }}</Text>
        <Text type="supporting"><strong>Recommendation:</strong> {{ MISSING_PRINCIPLE.recommendation }}</Text>
        <Text type="supporting"><Link :href="motionLabHref('/pages/motion-lab/published/')">The published page against the proposal, conflict by conflict</Link></Text>
      </VStack></Card>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.rubric__pane { min-width: 0; display: grid; align-content: start; gap: var(--spacing-2); padding: var(--spacing-3); border: 1px solid var(--color-border); border-radius: var(--radius-container); }
.rubric__verdict { border-inline-start: 2px solid var(--color-border); padding-inline-start: 10px; }
.rubric__verdict--pass { border-inline-start-color: var(--color-background-success); }
.rubric__verdict--fail { border-inline-start-color: var(--color-background-error); }
</style>
