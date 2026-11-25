<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Heading, Pagination, Stack, Table} from '@syntrofic/core';

const DATA = [
  {
    id: '1',
    date: 'Apr 18',
    description: 'Payment received',
    amount: '$2,450.00',
  },
  {
    id: '2',
    date: 'Apr 15',
    description: 'Subscription renewal',
    amount: '$99.00',
  },
  {id: '3', date: 'Apr 12', description: 'Refund issued', amount: '-$180.00'},
  {id: '4', date: 'Apr 10', description: 'Invoice paid', amount: '$1,200.00'},
];

const page = ref(1);

const pageSize = ref(10);

const root = {width: '100%', maxWidth: '500px'};

const pagination = {paddingTop: '8px', flexDirection: 'row-reverse'} as const;
</script>

<template>
  <Stack direction="vertical" :style="root">
    <Heading :level="4">Transactions</Heading>
    <Table
      id-key="id"
      :columns="[
        {key: 'date', header: 'Date'},
        {key: 'description', header: 'Description'},
        {key: 'amount', header: 'Amount'},
      ]"
      :data="DATA"
    />
    <Pagination
      :page="page" :on-change="next => page = next"
      :total-items="350"
      :page-size="pageSize"
      :on-page-size-change="next => pageSize = next"
      :page-size-options="[10, 25, 50, 100]"
      variant="count"
      :style="pagination"
    />
  </Stack>
</template>
