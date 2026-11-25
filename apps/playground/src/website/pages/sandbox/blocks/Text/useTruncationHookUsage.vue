<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@syntrofic/core/Table';
import TruncationPreviewCell from './TruncationPreviewCell.vue';

const files = [
  {name: 'build', path: 'artifacts/release/build-20261103-120344/index.html', lines: 1},
  {name: 'bundle', path: 'reports/coverage/packages/core/src/components/Calendar/index.html', lines: 2},
  {name: 'readme', path: 'README.md', lines: 1},
] as const;
</script>

<template>
  <Table>
    <TableHeader>
      <TableRow><TableHeaderCell>Asset</TableHeaderCell><TableHeaderCell>Path</TableHeaderCell></TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="file in files" :key="file.name">
        <TableCell>{{ file.name }}</TableCell>
        <TableCell><TruncationPreviewCell :text="file.path" :max-lines="file.lines" /></TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
