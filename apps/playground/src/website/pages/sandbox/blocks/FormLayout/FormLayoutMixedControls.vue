<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {CheckboxList, CheckboxListItem, FormLayout, Selector, TextInput} from '@syntrofic/core';

const name = ref('Maya Torres');
const role = ref<string | null>('editor');
const notifications = ref(['email', 'push']);
</script>

<template>
  <FormLayout>
    <TextInput label="Full Name" v-model:value="name" />
    <Selector
      label="Role"
      v-model:value="role"
      :options="[
        {label: 'Viewer', value: 'viewer'},
        {label: 'Editor', value: 'editor'},
        {label: 'Admin', value: 'admin'},
      ]"
    />
    <CheckboxList
      label="Notifications"
      v-model:value="notifications">
      <CheckboxListItem label="Email" value="email" />
      <CheckboxListItem label="SMS" value="sms" />
      <CheckboxListItem label="Push" value="push" />
    </CheckboxList>
  </FormLayout>
</template>
