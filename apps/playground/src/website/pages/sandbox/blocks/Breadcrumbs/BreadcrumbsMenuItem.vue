<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {BreadcrumbItem, Breadcrumbs, type BreadcrumbMenuOption} from '@syntrofic/core';

const teamMenu: BreadcrumbMenuOption[] = [
  {label: 'Design', onClick: () => {}},
  {label: 'Engineering', onClick: () => {}},
  {type: 'divider'},
  {label: 'Data', onClick: () => {}},
];
</script>

<template>
  <Breadcrumbs>
    <BreadcrumbItem href="/">Home</BreadcrumbItem>
    <BreadcrumbItem :menu="teamMenu">Teams</BreadcrumbItem>
    <BreadcrumbItem is-current>Overview</BreadcrumbItem>
  </Breadcrumbs>
</template>
