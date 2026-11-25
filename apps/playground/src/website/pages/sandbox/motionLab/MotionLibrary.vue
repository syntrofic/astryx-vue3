<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {AUDIT_COUNTS, TRANSFORM_TRANSITIONS} from './__generated__/motionAudit';
import {ALREADY_RIGHT, BLOCKERS, CHEAP_WINS, MOTION_BUNDLE_KB, buttonFindings} from './libraryCompat';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionPressRig from './MotionPressRig.vue';
import {motionLabHref} from './motionLabNavigation';

const pressPanes = [
  {tone: 'before', label: 'transition: transform — today'},
  {tone: 'neutral', label: 'transition: scale — the middle path'},
  {tone: 'after', label: 'no transition — what the brief proposes'},
] as const;
const transformComponents = [...new Set(TRANSFORM_TRANSITIONS.map(site => site.component))];
const buttonSites = buttonFindings().transformSites.map(site => `${site.file}:${site.line}`);
</script>

<template>
  <MotionLabPageFrame title="Motion library compatibility"
    intro="What a team that installs motion.dev runs into today, and the smallest set of changes that makes Astryx compose with it. Three blockers, in the order they bite."
    decides="Which blockers need to be fixed, and whether Button keeps its press transition.">
    <template #badges><Badge variant="info" label="CSS-first" /></template>
    <Banner status="info" title="Stay CSS-first and become explicitly compatible"
      :description="`Motion adds about ${MOTION_BUNDLE_KB}KB for each consumer. The proposal keeps CSS for the default path and addresses three blockers for teams that install Motion themselves.`" />
    <MotionLabDemoCard v-for="(blocker, index) in BLOCKERS" :key="blocker.id" :title="`${index + 1}. ${blocker.title}`" :question="blocker.symptom">
      <template #badges><Badge variant="error" :label="blocker.severity" /></template>
      <MotionLabComparePanes v-if="blocker.id === 'transform-transitions'" :panes="pressPanes">
        <template #before><MotionPressRig technique="transform" /></template>
        <template #neutral><MotionPressRig technique="scale" /></template>
        <template #after><MotionPressRig technique="none" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <VStack :gap="1"><Text type="label" weight="semibold">Cause</Text><Text color="secondary">{{ blocker.cause }}</Text></VStack>
        <VStack :gap="1"><Text type="label" weight="semibold">Fix</Text><Text color="secondary">{{ blocker.fix }}</Text></VStack>
        <template v-if="blocker.id === 'transform-transitions'">
          <Banner status="warning" :title="`Measured: ${AUDIT_COUNTS.transformTransitions} sites across ${AUDIT_COUNTS.transformTransitionComponents} components`">
            <template #description>
              <template v-if="buttonSites.length">Button declares a transform transition at {{ buttonSites.join(', ') }} and applies <code>scale(0.98)</code> on <code>:active</code>.</template>
              <template v-else>The current snapshot did not identify a Button transform transition.</template>
            </template>
          </Banner>
          <Card :padding="0" class="motion-library__table">
            <Table density="compact">
              <TableHeader><TableRow><TableHeaderCell>Component</TableHeaderCell><TableHeaderCell>Site</TableHeaderCell><TableHeaderCell>Declaration</TableHeaderCell></TableRow></TableHeader>
              <TableBody>
                <TableRow v-for="site in TRANSFORM_TRANSITIONS" :key="`${site.file}:${site.line}`">
                  <TableCell><Text weight="semibold">{{ site.component }}</Text></TableCell>
                  <TableCell><Text type="code">{{ site.file }}:{{ site.line }}</Text></TableCell>
                  <TableCell><Text type="code" color="secondary">{{ site.decl ?? '—' }}</Text></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          <Text type="supporting" color="secondary">{{ transformComponents.length }} components. Most sites are chevrons or menus. Button is the common consumer-facing surface in this list.</Text>
          <Text type="supporting" color="secondary">{{ transformComponents.join(', ') }}</Text>
        </template>
        <VStack :gap="1"><Text type="label" weight="semibold">Cost</Text><Text color="secondary">{{ blocker.cost }}</Text></VStack>
        <Text v-if="blocker.id === 'overlay-exit'" type="supporting" color="secondary">
          <Link :href="motionLabHref('/pages/motion-lab/exit-gap/')">See the native top-layer exit</Link>. Both issues depend on retaining the top-layer surface through dismissal.
        </Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">Cheap wins</Heading>
      <Text color="secondary">These changes can land independently of the composition decision.</Text>
      <Grid :columns="{minWidth: 280}" :gap="3">
        <Card v-for="win in CHEAP_WINS" :key="win.id" :padding="4">
          <VStack :gap="1.5"><Text weight="semibold">{{ win.title }}</Text><Text type="supporting" color="secondary">{{ win.detail }}</Text>
            <Badge v-if="win.evidence" :label="win.evidence" /></VStack>
        </Card>
      </Grid>
      <Text type="supporting" color="secondary">The audit scans styles. The brief’s count of eight overlays with a ref gap still needs a prop type audit.</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="2">What already works</Heading>
      <Grid :columns="{minWidth: 260}" :gap="3">
        <Card v-for="item in ALREADY_RIGHT" :key="item.title" :padding="4">
          <VStack :gap="1.5"><HStack :gap="1.5" v-align="center"><Badge variant="success" label="ok" /><Text weight="semibold">{{ item.title }}</Text></HStack>
            <Text type="supporting" color="secondary">{{ item.detail }}</Text></VStack>
        </Card>
      </Grid>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.motion-library__table { overflow: auto; }
</style>
