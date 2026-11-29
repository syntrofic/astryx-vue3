<script setup lang="ts">
/**
 * 包文档操作区 —— 移植上游 apps/docsite/src/components/docs/PackageActions.tsx：
 * Install v<x> popover（编号步骤 + 可复制代码块）+ View Components CTA。
 */
import {computed} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Popover} from '@syntrofic/core/Popover';
import registry from '../../data/componentRegistry.generated.json';

const props = defineProps<{
  name: string;
  version: string;
  canaryOnly: boolean;
}>();

const installName = computed(() =>
  props.canaryOnly ? `${props.name}@canary` : props.name,
);

const isCli = computed(() => props.name === '@astryxdesign/cli');

const steps = computed(() => {
  if (isCli.value) {
    return [
      {label: 'Install the CLI', code: `npm install -D ${installName.value}`, lang: 'bash'},
      {label: 'List available components', code: 'npx @astryxdesign/cli component --list', lang: 'bash'},
    ];
  }
  return [
    {label: 'Install the package', code: `npm install ${installName.value}`, lang: 'bash'},
    {
      label: 'Import what you need',
      code: `import {...} from '${props.name}/ComponentName'`,
      lang: 'typescript',
    },
  ];
});

/** 上游 CTA：包内第一个非 hidden 组件。 */
const firstComponent = computed(() => {
  for (const components of Object.values(registry.components)) {
    for (const component of components as {name: string; package?: string; isHidden?: boolean; hidden?: boolean}[]) {
      const pkg = (component as {package?: string}).package;
      const hidden = (component as {isHidden?: boolean; hidden?: boolean}).isHidden
        ?? (component as {hidden?: boolean}).hidden
        ?? false;
      if (!hidden && (pkg === props.name || pkg == null)) {
        if (pkg === props.name) return component.name;
      }
    }
  }
  // 退化：按包名在 registry 包映射中查找
  for (const components of Object.values(registry.components)) {
    for (const component of components as {name: string; package?: string}[]) {
      if (component.package === props.name) return component.name;
    }
  }
  return null;
});
</script>

<template>
  <HStack :gap="2" align="center">
    <Popover :width="360" placement="below" alignment="start">
      <Button variant="primary" :label="`Install v${version}`" />
      <template #content>
        <VStack :gap="3" align="start">
          <template v-for="(step, index) in steps" :key="index">
            <Text weight="semibold">{{ index + 1 }}. {{ step.label }}</Text>
            <Card :padding="0" width="100%">
              <CodeBlock :code="step.code" :language="step.lang" :has-copy-button="true" />
            </Card>
          </template>
        </VStack>
      </template>
    </Popover>
    <Button
      v-if="firstComponent"
      variant="secondary"
      label="View Components"
      :href="`#/components/${firstComponent}`" />
  </HStack>
</template>
