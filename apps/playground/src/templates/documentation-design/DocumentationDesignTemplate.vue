<script setup lang="ts">
import {h, reactive} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Table, pixel} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import DocumentationArticle from '../shared/DocumentationArticle.vue';

const outline = [
  {id: 'usage', label: 'Usage', level: 2},
  {id: 'best-practices', label: 'Best practices', level: 3},
  {id: 'examples', label: 'Examples', level: 2},
];
const variants = [
  {label: 'Flat', variant: 'ghost'},
  {label: 'Default', variant: 'secondary'},
  {label: 'Primary', variant: 'primary'},
  {label: 'Destructive', variant: 'destructive'},
] as const;
const examples = [
  {
    key: 'semantics', title: 'Semantics',
    description: 'We have four semantic buttons types: flat, default, primary, and destructive. Flat buttons are used to limit visual prominence, whereas primary emphasizes a single action. Use destructive for deletions that trigger dialog confirmations.',
    code: variants.map(({label, variant}) => `<Button label="${label}" variant="${variant}" />`).join('\n'),
  },
  {
    key: 'badge', title: 'Default button with badge',
    description: 'Buttons can include a badge to highlight new or updated actions.',
    code: '<Button label="Button" variant="secondary">\n  <template #end-content>\n    <Badge label="New" variant="info" />\n  </template>\n</Button>',
  },
];
type Practice = {id: string; type: 'do' | 'dont'; text: string} & Record<string, unknown>;
const practices: Practice[] = [
  {id: 'hierarchy', type: 'do', text: 'Convey clear action hierarchy: Each surface should only have 1 primary button. A majority of buttons should be in default or flat style.'},
  {id: 'clarity', type: 'do', text: 'Promote clarity: Consider labels alongside icons where appropriate.'},
  {id: 'overuse', type: 'dont', text: 'Overuse primary or special buttons: Overusing colored buttons will result in a page with less intentionality, create visual confusion and a lack of page hierarchy.'},
];
const columns: TableColumn<Practice>[] = [
  {key: 'type', header: 'Guidance', width: pixel(125), renderCell: row => h(Badge, {
    label: row.type === 'do' ? 'Do' : 'Don’t',
    variant: row.type === 'do' ? 'success' : 'error',
  })},
  {key: 'text', header: 'Practices', renderCell: row => h(Text, {type: 'body', textWrap: 'wrap'}, () => row.text)},
];
const tabs = reactive<Record<string, string>>({});
const showToast = useToast();
const actionText = {craft: 'open in Craft', cli: 'be sent to the CLI', fullscreen: 'open full screen'};

function previewAction(action: keyof typeof actionText) {
  showToast({body: `Demo: this example would ${actionText[action]} here`});
}
</script>

<template>
  <DocumentationArticle title="Button" updated="March 30, 2026 · Updated 5:40 p.m. PST" :outline="outline">
    <Card variant="muted" :padding="0">
      <Center :height="360">
        <Button label="Button" variant="secondary">
          <template #icon><Icon icon="check" /></template>
          <template #end-content><Badge label="New" variant="info" /></template>
        </Button>
      </Center>
    </Card>
    <VStack :gap="4">
      <Heading id="usage" :level="2">Usage</Heading>
      <Text type="large" weight="normal">
        Buttons provide visual cues for actions and events. These fundamental components allow users to commit actions and navigate a page flow. Use a Button when a user needs to submit a form, start a new task or action, or trigger a new UI element to appear on the page.
      </Text>
      <Heading id="best-practices" :level="3">Best practices</Heading>
      <Table :data="practices" :columns="columns" id-key="id" dividers="none" density="spacious" />
    </VStack>
    <Divider />
    <VStack :gap="4">
      <Heading id="examples" :level="2">Examples</Heading>
      <Text type="large" weight="normal">Explore common configurations, variations, and states for this component.</Text>
    </VStack>
    <VStack :gap="8">
      <Card v-for="example in examples" :key="example.key" :padding="0">
        <Section :padding="3" variant="transparent">
          <HStack :gap="3" v-align="center" wrap="wrap">
            <StackItem size="fill"><Text type="body" weight="medium">{{ example.title }}</Text></StackItem>
            <HStack :gap="1" v-align="center" wrap="wrap">
              <Button label="Open in Craft" variant="ghost" size="sm" @click="previewAction('craft')">
                <template #icon><Icon icon="externalLink" /></template>
              </Button>
              <Button label="Send to CLI" variant="ghost" size="sm" @click="previewAction('cli')" />
              <Button label="Fullscreen" variant="ghost" size="sm" @click="previewAction('fullscreen')" />
            </HStack>
          </HStack>
        </Section>
        <Center :height="280">
          <HStack v-if="example.key === 'semantics'" :gap="3" v-align="center" h-align="center" wrap="wrap">
            <Button v-for="button in variants" :key="button.variant" :label="button.label" :variant="button.variant" />
          </HStack>
          <Button v-else label="Button" variant="secondary">
            <template #end-content><Badge label="New" variant="info" /></template>
          </Button>
        </Center>
        <Section variant="muted" :padding="3" :dividers="['top']">
          <VStack :gap="3">
            <TabList :aria-label="example.title + ' details'" :value="tabs[example.key] ?? 'description'"
              size="sm" class="tpl-design-doc-tabs" @update:value="tabs[example.key] = $event">
              <Tab value="description" label="Description" />
              <Tab value="code" label="Code" />
            </TabList>
            <Text v-if="(tabs[example.key] ?? 'description') === 'description'" type="body">{{ example.description }}</Text>
            <CodeBlock v-else :code="example.code" language="html" width="100%" />
          </VStack>
        </Section>
      </Card>
    </VStack>
  </DocumentationArticle>
</template>

<style scoped>
.tpl-design-doc-tabs {margin-inline-start: -12px;}
</style>
