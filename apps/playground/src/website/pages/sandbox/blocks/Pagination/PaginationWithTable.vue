<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Pagination, Stack, Table} from '@syntrofic/core';

const ALL_DATA = [
  {id: '1', name: 'Olivia Chen', role: 'Engineer', status: 'Active'},
  {id: '2', name: 'Marcus Rivera', role: 'Designer', status: 'Active'},
  {id: '3', name: 'Aisha Patel', role: 'Marketing', status: 'Invited'},
  {id: '4', name: 'James Okafor', role: 'Engineer', status: 'Active'},
  {id: '5', name: 'Sofia Nguyen', role: 'Sales', status: 'Active'},
  {id: '6', name: 'Liam Johansson', role: 'Engineer', status: 'Inactive'},
  {id: '7', name: 'Elena Kowalski', role: 'Designer', status: 'Active'},
  {id: '8', name: 'David Kim', role: 'Marketing', status: 'Active'},
  {id: '9', name: 'Priya Sharma', role: 'Sales', status: 'Invited'},
  {id: '10', name: 'Noah Tanaka', role: 'Engineer', status: 'Active'},
  {id: '11', name: 'Fatima Al-Rashid', role: 'Designer', status: 'Active'},
  {id: '12', name: 'Carlos Mendez', role: 'Marketing', status: 'Inactive'},
];

const page = ref(1);

const PAGE_SIZE = 4;
const start = computed(() => (page.value - 1) * PAGE_SIZE);
const pageData = computed(() => ALL_DATA.slice(start.value, start.value + PAGE_SIZE));
</script>

<template>
  <Stack direction="vertical" style="width: 100%; max-width: 500px">
    <Table
      id-key="id"
      :columns="[
        {key: 'name', header: 'Name'},
        {key: 'role', header: 'Role'},
        {key: 'status', header: 'Status'},
      ]"
      :data="pageData"
    />
    <Pagination
      :page="page" :on-change="next => page = next"
      :total-items="ALL_DATA.length"
      :page-size="PAGE_SIZE"
      variant="count"
      size="sm"
      style="justify-content: center; padding-top: 8px"
    />
  </Stack>
</template>
