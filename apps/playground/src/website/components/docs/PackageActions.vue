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

/** 上游 CTA：包内第一个非 hidden 组件。
 *  registry.components is keyed by package name; individual entries do not
 *  carry a `package` field, so looking at component.package never matched. */
const firstComponent = computed(() => {
  const groups = registry.components as Record<string, {name: string; isHidden?: boolean; hidden?: boolean}[]>;
  const pack = groups[props.name] ?? [];
  const found = pack.find(component => !(component.isHidden ?? component.hidden ?? false));
  return found?.name ?? null;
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
