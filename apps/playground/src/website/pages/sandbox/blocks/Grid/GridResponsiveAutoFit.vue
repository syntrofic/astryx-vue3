<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {
  Card, Grid, Layout, LayoutContent, LayoutPanel, ResizeHandle, Text, VStack, useResizable,
} from '@syntrofic/core';

const teams = [
  {name: 'Design Systems', members: 8},
  {name: 'Frontend Platform', members: 12},
  {name: 'Developer Experience', members: 6},
  {name: 'Accessibility', members: 4},
  {name: 'Performance', members: 7},
  {name: 'Mobile Infrastructure', members: 9},
];

const gridPanel = useResizable({defaultSize: 480, minSize: 100, maxSize: 480});
</script>

<template>
  <Card variant="muted" :padding="0" :height="400" width="100%" style="max-width: 500px">
    <Layout height="fill">
      <template #start>
        <LayoutPanel :width="gridPanel.size" :has-divider="false" style="padding: var(--spacing-4)">
          <Grid :columns="{minWidth: 180, repeat: 'fit'}" :gap="4" width="100%">
            <Card v-for="team in teams" :key="team.name">
              <VStack :gap="1">
                <Text type="label" display="block">{{ team.name }}</Text>
                <Text type="supporting" display="block">{{ team.members }} members</Text>
              </VStack>
            </Card>
          </Grid>
        </LayoutPanel>
        <ResizeHandle
          direction="horizontal"
          has-divider
          is-always-visible
          :resizable="gridPanel.props"
          label="Resize grid"
        />
      </template>
      <template #content><LayoutContent /></template>
    </Layout>
  </Card>
</template>
