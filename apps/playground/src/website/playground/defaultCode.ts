// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/defaultCode.ts — the same
// minimal Card example, authored as a Vue SFC (the deliberate compilation-
// target divergence; everything else about its role is identical).

/**
 * @file defaultCode.ts
 * @output The default Vue SFC source shown in the playground's code editor.
 * @position Playground — the initial example users see and edit.
 */

export const DEFAULT_CODE = `<script setup lang="ts">
import {Card} from '@syntrofic/core/Card';
import {
  Layout,
  LayoutHeader,
  LayoutContent,
  LayoutFooter,
  HStack,
} from '@syntrofic/core/Layout';
import {Text, Heading} from '@syntrofic/core/Text';
import {Button} from '@syntrofic/core/Button';
</script>

<template>
  <Card :width="400" :padding="4">
    <Layout>
      <template #header>
        <LayoutHeader has-divider>
          <Heading :level="2">Welcome</Heading>
        </LayoutHeader>
      </template>
      <template #content>
        <LayoutContent>
          <Text type="body" color="secondary">
            Try out components in the code editor, open a ready-made template,
            and build your own theme in the theme editor — all in one place.
          </Text>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter has-divider>
          <HStack h-align="end">
            <Button label="Get started" variant="primary" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>
  </Card>
</template>
`;
