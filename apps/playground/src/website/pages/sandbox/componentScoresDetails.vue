<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Code} from '@syntrofic/core/Code';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Section} from '@syntrofic/core/Section';
import {Heading, Text} from '@syntrofic/core/Text';
import {formatAuditMode, gradeVariants, readAuditSection, repo, SECTION_TITLES,
  sectionResultLabel, type LedgerEntry,
} from './componentScoresData';

const props = defineProps<{entry: LedgerEntry; currentRubricVersion: string | null; local?: boolean}>();
const repository = 'https://github.com/' + repo;
const blockCount = computed(() => props.entry.blocks?.count ?? 0);
const blocks = computed(() => props.entry.blocks?.open ?? []);
const unpublished = computed(() => Math.max(0, blockCount.value - blocks.value.length));
const sections = computed(() => Object.entries(SECTION_TITLES).map(([id, title]) => ({
  id, title, ...readAuditSection(props.entry, id),
})));
const countLabel = (value: number | null) => typeof value === 'number' ? String(value) : 'Not published';
const isExternalReference = (value: string) => /^https?:\/\//.test(value);
function reference(value: string) {
  return isExternalReference(value) ? value : repository + '/blob/' + (props.entry.commit ?? 'main') + '/' + value;
}
</script>

<template>
  <VStack :gap="5">
    <HStack :gap="2" v-align="center" wrap="wrap">
      <Badge :variant="entry.grade ? gradeVariants[entry.grade] ?? 'neutral' : 'neutral'" :label="entry.grade ?? 'Unscored'" />
      <Text type="large" :xstyle="{fontVariantNumeric: 'tabular-nums'}">
        {{ typeof entry.score === 'number' ? entry.score.toFixed(1) + ' / 100' : 'Score unavailable' }}
      </Text>
      <Badge v-if="blockCount > 0" variant="error" :label="blockCount + ' open BLOCK' + (blockCount === 1 ? '' : 's')" />
    </HStack>
    <Section v-if="entry.rubricVersion && currentRubricVersion && entry.rubricVersion !== currentRubricVersion" variant="muted" :padding="3">
      <Text type="supporting">
        This audit used rubric v{{ entry.rubricVersion }}; the current ledger uses v{{ currentRubricVersion }}. Scores across rubric versions may not be directly comparable.
      </Text>
    </Section>

    <VStack :gap="3">
      <Heading :level="3">Audit metadata</Heading>
      <MetadataList columns="multi" :label="{position: 'top'}">
        <MetadataListItem label="Last audited">{{ entry.lastAudited ?? 'Not published' }}</MetadataListItem>
        <MetadataListItem label="Audit mode">{{ formatAuditMode(entry.mode) }}</MetadataListItem>
        <MetadataListItem label="Rubric version">{{ entry.rubricVersion ?? 'Not published' }}</MetadataListItem>
        <MetadataListItem label="Audited commit">
          <Code v-if="entry.commit && local">{{ entry.commit }}</Code>
          <Link v-else-if="entry.commit" :href="repository + '/commit/' + entry.commit" is-external-link><Code>{{ entry.commit }}</Code></Link>
          <template v-else>Not published</template>
        </MetadataListItem>
        <MetadataListItem label="Distinct defects">{{ countLabel(entry.distinct_defects) }}</MetadataListItem>
        <MetadataListItem label="FIXes">{{ countLabel(entry.fixes) }}</MetadataListItem>
        <MetadataListItem label="NITs">{{ countLabel(entry.nits) }}</MetadataListItem>
      </MetadataList>
    </VStack>
    <Divider />

    <VStack :gap="3">
      <Heading :level="3">Open BLOCKs</Heading>
      <Text v-if="blockCount === 0" color="secondary">No open BLOCKs recorded.</Text>
      <Card v-for="(block, index) in blocks" :key="block.id + '-' + index">
        <VStack :gap="2">
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Text weight="medium">{{ block.id }}</Text>
            <Text v-if="block.issue && local" type="supporting">Issue #{{ block.issue }}</Text>
            <Link v-else-if="block.issue" :href="repository + '/issues/' + block.issue" type="supporting" is-external-link>Issue #{{ block.issue }}</Link>
            <Text v-else type="supporting" color="secondary">No issue filed</Text>
          </HStack>
          <Text v-if="block.section" type="supporting" color="secondary">{{ block.section }}</Text>
          <Text>{{ block.summary }}</Text>
          <VStack v-if="block.evidence" :gap="1">
            <Text type="label">Evidence</Text>
            <Text type="supporting" color="secondary">{{ block.evidence }}</Text>
          </VStack>
        </VStack>
      </Card>
      <Text v-if="unpublished > 0" type="supporting" color="secondary">
        +{{ unpublished }} BLOCK detail{{ unpublished === 1 ? '' : 's' }} not individually published. The total above is authoritative.
      </Text>
    </VStack>
    <Divider />

    <VStack :gap="4">
      <Heading :level="3">Rubric sections</Heading>
      <VStack v-for="(section, index) in sections" :key="section.id" :gap="2">
        <Divider v-if="index" />
        <VStack :gap="1">
          <Heading :level="4">{{ section.title }}</Heading>
          <HStack :gap="3" wrap="wrap">
            <Text weight="medium" :xstyle="{fontVariantNumeric: 'tabular-nums'}">{{ sectionResultLabel(section) }}</Text>
            <Text type="supporting" color="secondary">{{ section.weight }}% weight</Text>
          </HStack>
        </VStack>
        <Text v-if="section.state === 'limited'" type="supporting" color="secondary">
          Fewer than one third of the section produced a non-vacuous verdict, so this score is informational and its weight was redistributed.
        </Text>
        <Text v-if="section.note">{{ section.note }}</Text>
      </VStack>
    </VStack>

    <template v-if="entry.evidence?.length">
      <Divider />
      <VStack :gap="3">
        <Heading :level="3">Evidence</Heading>
        <Section v-for="(item, index) in entry.evidence" :key="item.label + '-' + index" variant="muted" :padding="3">
          <VStack :gap="2">
            <Text weight="medium">{{ item.label }}</Text>
            <template v-if="item.path">
              <Code v-if="item.path.startsWith('/') || (local && !isExternalReference(item.path))">{{ item.path }}</Code>
              <Link v-else :href="reference(item.path)" type="supporting" is-external-link>{{ item.path }}</Link>
            </template>
            <Text v-if="item.note" type="supporting" color="secondary">{{ item.note }}</Text>
          </VStack>
        </Section>
      </VStack>
    </template>
    <template v-if="entry.notes">
      <Divider />
      <VStack :gap="2">
        <Heading :level="3">Audit notes</Heading>
        <Text>{{ entry.notes }}</Text>
      </VStack>
    </template>
  </VStack>
</template>
