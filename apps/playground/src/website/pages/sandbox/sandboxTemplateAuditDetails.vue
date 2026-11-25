<script setup lang="ts">
import {computed} from 'vue';
import {Badge, Code, Divider, Heading, HStack, Link, MetadataList, MetadataListItem, Section, Text, VStack} from '@syntrofic/core';
import {TEMPLATE_AUDIT_CATEGORIES} from './sandboxTemplateAuditLedger';
import {auditPrompt, auditSourceUrl, evidenceUrl, gradeVariant, statusBadges, type AuditRow} from './sandboxTemplateAuditRows';
import AuditCopy from './sandboxTemplateAuditCopy.vue';

const props = defineProps<{row: AuditRow}>();
const audit = computed(() => props.row.audit);
const categories = computed(() => TEMPLATE_AUDIT_CATEGORIES.map(definition => ({
  ...definition, result: audit.value?.categories[definition.id],
})));
const evidence = computed(() => audit.value?.evidence.map(item => ({...item, href: evidenceUrl(item.href)})) ?? []);
const screenshots = computed(() => evidence.value.filter(item => item.label.toLowerCase().includes('screenshot')));
</script>

<template>
  <VStack v-if="audit" :gap="5">
    <VStack :gap="2">
      <HStack :gap="2" v-align="center" wrap="wrap">
        <Badge :label="row.type" :variant="row.type === 'Page' ? 'info' : 'neutral'" />
        <Badge v-if="row.isShowcase" label="Showcase" variant="info" />
      </HStack>
      <HStack :gap="2" v-align="center" wrap="wrap">
        <Badge :variant="gradeVariant[audit.grade]" :label="audit.grade" />
        <Text type="large" has-tabular-numbers>{{ audit.score }} / 100</Text>
      </HStack>
      <Link :href="row.href" target="_blank" rel="noopener noreferrer">Open template preview</Link>
    </VStack>
    <Section v-if="audit.status === 'historical'" variant="muted" :padding="3">
      <Text type="supporting">This score was recovered from a historical merge record. It has not been re-run against the current template at HEAD, so use it as provenance rather than a fresh certification.</Text>
    </Section>
    <VStack :gap="3">
      <Heading :level="3">Audit metadata</Heading>
      <MetadataList columns="multi" :label="{position: 'top'}">
        <MetadataListItem label="Last audited">{{ audit.lastAudited }}</MetadataListItem>
        <MetadataListItem label="Audit status">{{ audit.status === 'current' ? 'Current' : 'Historical' }}</MetadataListItem>
        <MetadataListItem label="Rubric">{{ audit.rubricVersion }}</MetadataListItem>
        <MetadataListItem label="Current grade threshold">B starts at 75</MetadataListItem>
        <MetadataListItem label="For component">{{ row.component === 'n/a' ? 'Page template' : row.component }}</MetadataListItem>
        <MetadataListItem label="Audited commit">
          <Code v-if="row.isLocalAudit">{{ audit.commit.slice(0, 12) }}</Code>
          <Link v-else :href="'https://github.com/meta/astryx/commit/' + encodeURIComponent(audit.commit)" is-external-link><Code>{{ audit.commit.slice(0, 12) }}</Code></Link>
        </MetadataListItem>
        <MetadataListItem v-if="audit.recordedGrade" label="Recorded grade wording">{{ audit.recordedGrade }}</MetadataListItem>
      </MetadataList>
    </VStack>
    <Divider />
    <VStack :gap="4">
      <VStack :gap="1">
        <Heading :level="3">Rubric categories</Heading>
        <Text type="supporting" color="secondary">Unpublished category scores stay blank; they are not reconstructed from the total.</Text>
      </VStack>
      <Section v-for="category in categories" :key="category.id" variant="muted" :padding="3">
        <VStack :gap="2">
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Text weight="medium">{{ category.title }}</Text>
            <Text has-tabular-numbers>{{ category.result?.score ?? '—' }} / {{ category.max }}</Text>
            <Badge :variant="category.result ? statusBadges[category.result.status][1] : 'neutral'"
              :label="category.result ? statusBadges[category.result.status][0] : 'Not published'" />
          </HStack>
          <Text v-if="category.result?.note" type="supporting" color="secondary">{{ category.result.note }}</Text>
        </VStack>
      </Section>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3">Findings</Heading>
      <Text v-for="(finding, index) in audit.findings" :key="index">• {{ finding }}</Text>
      <Text v-if="!audit.findings.length" color="secondary">No findings were published.</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="3">Top fixes</Heading>
      <Text v-for="(fix, index) in audit.topFixes" :key="index">{{ index + 1 }}. {{ fix }}</Text>
      <Text v-if="!audit.topFixes.length" color="secondary">{{ row.isLocalAudit
        ? 'This audit does not include an ordered fix list.'
        : 'No ordered fix list was published with this historical score.' }}</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="3">Screenshot tests</Heading>
      <template v-for="(item, index) in screenshots" :key="index">
        <Link v-if="item.href" :href="item.href" is-external-link>{{ item.label }}</Link>
        <Text v-else>{{ item.label }}</Text>
      </template>
      <Text v-if="!screenshots.length" color="secondary">{{ row.isLocalAudit
        ? 'This audit does not include screenshot evidence.'
        : 'No screenshot-test evidence was published in the recovered record. The re-audit prompt requests light, dark, and responsive browser coverage.' }}</Text>
    </VStack>
    <VStack :gap="3">
      <Heading :level="3">Evidence</Heading>
      <template v-for="(item, index) in evidence" :key="index">
        <Link v-if="item.href" :href="item.href" is-external-link>{{ item.label }}</Link>
        <Text v-else>{{ item.label }}</Text>
      </template>
    </VStack>
    <Section variant="muted" :padding="3">
      <VStack :gap="2">
        <Text weight="medium">Audit notes</Text>
        <Text type="supporting">{{ audit.notes }}</Text>
      </VStack>
    </Section>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3">Source and re-audit</Heading>
      <Code v-if="row.isLocalAudit && row.sourcePath">{{ row.sourcePath }}</Code>
      <template v-else>
        <Link :href="auditSourceUrl(row.codePath, audit.commit)" is-external-link type="supporting">{{ row.codePath }}</Link>
        <Link :href="auditSourceUrl(row.docPath, audit.commit)" is-external-link type="supporting">{{ row.docPath }}</Link>
      </template>
      <HStack :gap="2" wrap="wrap">
        <AuditCopy :text="auditPrompt(row)" label="Copy re-audit prompt" />
        <AuditCopy :text="(row.isLocalAudit && row.sourcePath) || row.codePath" label="Copy code path" />
        <AuditCopy :text="row.docPath" label="Copy doc path" />
      </HStack>
    </VStack>
  </VStack>
</template>
