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
import {motionLabHref} from './motionLabNavigation';
import {AUDIT_COUNTS} from './__generated__/motionAudit';
import {BRIEF_DEFECTS, COMMITMENTS, OPEN_QUESTIONS, RISKS, STAGES, type OpenQuestion} from './openQuestions';

const urgencyVariant: Record<OpenQuestion['urgency'], 'error' | 'warning' | 'neutral'> = {
  'decide first': 'error', 'decide before the sweep': 'warning',
  'decide before publishing': 'warning', 'can run late': 'neutral',
};
const blocking = OPEN_QUESTIONS.filter(question => question.urgency === 'decide first').length;
const committed = COMMITMENTS.filter(item => item.level === 'committed').length;
</script>

<template>
  <MotionLabPageFrame title="Plan &amp; open questions"
    intro="A dependency order for the work, the decisions that gate each stage, and the ones nobody has made yet. Sizes are relative; there are no dates, because the brief has none either."
    decides="Sequence, gates, and who has to answer what.">
    <template #badges><Badge variant="warning" :label="`${OPEN_QUESTIONS.length} open questions`" /></template>
    <Banner status="warning" :title="`${blocking} decisions sit above the first line of code`">
      <template #description>
        <Text>Springs in the theme contract and the mobile-token vocabulary both change the shape of the token contract, and both are breaking changes if they arrive after Foundation ships. Everything else can be decided while work runs — these two cannot.</Text>
      </template>
    </Banner>
    <VStack :gap="3">
      <Heading :level="2">Sequence</Heading>
      <Text color="secondary">Each stage lists what blocks it. A stage whose gate is still open does not start early; it starts twice.</Text>
      <Card v-for="stage in STAGES" :key="stage.id" :padding="4">
        <VStack :gap="3">
          <HStack :gap="2" wrap="wrap" v-align="center">
            <Heading :level="3">{{ stage.index }}. {{ stage.name }}</Heading><Badge :label="stage.size" />
          </HStack>
          <Text color="secondary">{{ stage.goal }}</Text>
          <VStack :gap="1">
            <Text v-for="(item, index) in stage.work" :key="item" color="secondary">{{ index + 1 }}. {{ item }}</Text>
          </VStack>
          <VStack v-if="stage.blockedBy.length" :gap="1.5">
            <HStack v-for="gate in stage.blockedBy" :key="gate" :gap="2" v-align="center" wrap="wrap">
              <Badge variant="error" label="gate" /><Text type="supporting" color="secondary">{{ gate }}</Text>
            </HStack>
          </VStack>
          <HStack v-else :gap="2" v-align="center">
            <Badge variant="success" label="unblocked" /><Text type="supporting" color="secondary">Nothing blocks this. It is the only stage that can start today.</Text>
          </HStack>
        </VStack>
      </Card>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">Scope discipline</Heading>
      <Banner status="error" title="Do not combine token retuning, presence architecture and component remediation in one rollout">
        <template #description><Text>All three move the visual-regression baselines. Rolled out separately, a failure is attributable: a baseline moved because a curve changed, or because a surface now animates out, or because a component was rewritten. Rolled out together, every failure is a bisect, and the bisect is across a quarter of work. This is also why Foundation ships tokens as aliases before it retunes a single value — the alias step is provably invisible, so anything the capture catches afterwards belongs to the retune.</Text></template>
      </Banner>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">Open questions</Heading>
      <Text color="secondary">Each one names what it needs, what it blocks, and where in the lab you can look at it instead of arguing about it.</Text>
      <Card v-for="question in OPEN_QUESTIONS" :key="question.id" :padding="4">
        <VStack :gap="2">
          <HStack :gap="2" v-align="center" wrap="wrap" justify="between">
            <Text weight="semibold">{{ question.question }}</Text><Badge :variant="urgencyVariant[question.urgency]" :label="question.urgency" />
          </HStack>
          <Grid :columns="{minWidth: 260}" :gap="3">
            <VStack :gap="1"><Text type="label" weight="semibold">Needs</Text><Text type="supporting" color="secondary">{{ question.needs }}</Text></VStack>
            <VStack :gap="1"><Text type="label" weight="semibold">Blocks</Text><Text type="supporting" color="secondary">{{ question.blocks }}</Text></VStack>
          </Grid>
          <Link :href="motionLabHref(question.href)">{{ question.hrefLabel }}</Link>
        </VStack>
      </Card>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">Committed and stretch</Heading>
      <Text color="secondary">Committed is what should be true at the end of H2 whatever else slips: {{ committed }} items. Stretch is {{ COMMITMENTS.length - committed }} more that are worth doing and safe to drop, because nothing in the committed list depends on them.</Text>
      <MotionEvidenceTable density="balanced" :columns="['Item', 'Level', 'Why']" :rows="COMMITMENTS.map(item => [item.item, item.level, item.why])">
        <template #cell-1="{value}"><Badge :variant="value === 'committed' ? 'success' : 'neutral'" :label="String(value)" /></template>
      </MotionEvidenceTable>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">Risks</Heading>
      <Text color="secondary">The brief’s six, and what the lab does about each. One of them the lab cannot help with at all, which is worth saying out loud.</Text>
      <MotionEvidenceTable density="balanced" :columns="['Risk', 'What the lab does about it']" :rows="RISKS.map(risk => [risk.risk, risk.mitigation])" />
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">Defects in the brief itself</Heading>
      <Text color="secondary">Found while building the lab, alongside the measurement corrections on the overview — the sweep is {{ AUDIT_COUNTS.hardcodedTotal }} sites rather than 28, and the transform blocker is {{ AUDIT_COUNTS.transformTransitions }} sites rather than “20+”.</Text>
      <Grid :columns="{minWidth: 300}" :gap="3">
        <Card v-for="defect in BRIEF_DEFECTS" :key="defect.defect" :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">{{ defect.defect }}</Text><Text type="supporting" color="secondary">{{ defect.detail }}</Text>
        </VStack></Card>
      </Grid>
    </VStack>
  </MotionLabPageFrame>
</template>
