<script setup lang="ts">
import {h, onMounted, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {useClipboard} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import DocumentationArticle from '../shared/DocumentationArticle.vue';

const outline = [
  {id: 'prerequisites', label: 'Prerequisites', level: 2},
  {id: 'install-package', label: 'Install the package', level: 2},
  {id: 'configure-theming', label: 'Configure theming', level: 2},
  {id: 'next-steps', label: 'Next steps', level: 2},
];
const prompt = 'Help me get set up with Product Name. Based on my project, do the following: 1. Install @astryxdesign/core and import its precompiled reset.css and astryx.css once at the app entry point. 2. Wrap my app in Theme with a theme package such as @astryxdesign/theme-neutral. 3. Replace one existing component with an Astryx equivalent.';
const copyPrompt = prompt + ' After setup, suggest relevant next steps based on my project.';
const prerequisites = ['Node.js 18+', 'React 19 or later', 'A package manager (npm, yarn, or pnpm)'];
const steps = [
  {
    title: 'Step 1: Install the core package',
    language: 'bash',
    code: 'npm install @astryxdesign/core',
  },
  {
    title: 'Step 2: Import the precompiled styles',
    description: 'Astryx ships precompiled CSS, so there is no build plugin to configure. Import the reset and component stylesheets once at your app entry point.',
    language: 'tsx',
    code: "import '@astryxdesign/core/reset.css';\nimport '@astryxdesign/core/astryx.css';",
  },
  {
    title: 'Step 3: Import your first component',
    language: 'tsx',
    code: `import { Button } from '@astryxdesign/core/Button';

export default function App() {
  return <Button label="Hello Astryx" variant="primary" />;
}`,
  },
];
const theming = `import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/theme-neutral/theme.css';

export default function App({ children }) {
  return <Theme theme={neutralTheme}>{children}</Theme>;
}`;
const nextSteps = [
  'Fundamental concepts — How theming, layout, and composition work',
  'Component API reference — Props, variants, and examples for every component',
  'Accessibility — Built-in a11y features and ARIA patterns',
  'CLI tools — Scaffold projects and manage templates',
  'Design tokens — Colors, spacing, typography, and sizing',
];
const isInteractive = ref(false);
onMounted(() => { isInteractive.value = true; });
const {copy} = useClipboard();
const showToast = useToast();
const tools = ['v0', 'Claude', 'ChatGPT', 'Cursor'].map(tool => ({
  label: 'Open in ' + tool,
  onClick: () => showToast({body: `Demo: this would open the prompt in ${tool} here`, uniqueID: 'open-' + tool.toLowerCase()}),
}));
const optionsButton = {
  label: 'More options',
  variant: 'ghost',
  size: 'sm',
  isIconOnly: true,
  icon: h(Icon, {icon: 'chevronDown'}),
} as const;
</script>

<template>
  <DocumentationArticle title="Getting started with Product Name" updated="Last updated March 30, 2026" :outline="outline">
    <Card>
      <VStack :gap="3">
        <HStack wrap="wrap" :gap="2" v-align="center">
          <StackItem size="fill">
            <HStack :gap="2" v-align="center">
              <Icon icon="info" size="sm" color="secondary" />
              <Text type="body" weight="semibold">AI Assistance</Text>
            </HStack>
          </StackItem>
          <Button v-if="isInteractive" label="Copy prompt" variant="ghost" size="sm" @click="copy(copyPrompt)">
            <template #icon><Icon icon="copy" /></template>
          </Button>
          <DropdownMenu :button="optionsButton" :items="tools" />
        </HStack>
        <Text type="body" color="secondary">{{ prompt }}</Text>
      </VStack>
    </Card>
    <VStack :gap="4">
      <Heading id="prerequisites" :level="2">Prerequisites</Heading>
      <List density="compact" list-style="disc">
        <ListItem v-for="item in prerequisites" :key="item">
          <template #label>{{ item }}</template>
        </ListItem>
      </List>
    </VStack>
    <Divider />
    <VStack :gap="4">
      <Heading id="install-package" :level="2">Install the package</Heading>
      <Text type="body">Every project starts with installing the core package. This gives you access to all components, tokens, and utilities.</Text>
      <VStack v-for="step in steps" :key="step.title" :gap="2">
        <Text type="body" weight="bold">{{ step.title }}</Text>
        <Text v-if="step.description" type="body" color="secondary">{{ step.description }}</Text>
        <CodeBlock :has-copy-button="isInteractive" :code="step.code" :language="step.language" width="100%" />
      </VStack>
    </VStack>
    <Divider />
    <VStack :gap="4">
      <Heading id="configure-theming" :level="2">Configure theming</Heading>
      <Text type="body">
        Astryx ships with a default theme that works out of the box. To customize colors, typography, and spacing, install a theme package, import its stylesheet, and wrap your app in Theme.
      </Text>
      <CodeBlock :has-copy-button="isInteractive" :code="theming" language="tsx" width="100%" />
      <Text type="body" color="secondary">See the theming guide for the full list of customizable tokens.</Text>
    </VStack>
    <Divider />
    <VStack :gap="4">
      <Heading id="next-steps" :level="2">Next steps</Heading>
      <List density="compact" list-style="disc">
        <ListItem v-for="item in nextSteps" :key="item">
          <template #label>{{ item }}</template>
        </ListItem>
      </List>
    </VStack>
  </DocumentationArticle>
</template>
