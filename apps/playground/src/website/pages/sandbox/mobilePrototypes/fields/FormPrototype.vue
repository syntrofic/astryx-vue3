<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Switch} from '@syntrofic/core/Switch';
import {TextInput} from '@syntrofic/core/TextInput';
import PrototypeScreen from '../PrototypeScreen.vue';
import Note from './PrototypeFieldNote.vue';

defineProps<{tablet?: boolean}>();
const name = ref('');
const email = ref('');
const plan = ref('pro');
const notify = ref(true);
</script>

<template>
  <PrototypeScreen title="FormLayout">
    <Note v-if="tablet">
      Above the breakpoint the form uses a <b>multi-column</b> layout — related fields sit
      side by side instead of stacking, making better use of the width.
    </Note>
    <Note v-else>
      Below the breakpoint, multi-column forms collapse to a <b>single column</b> with
      <b>labels above</b> each control. Full-width controls, comfortable tap targets.
    </Note>
    <div class="form-fields" :class="{'form-fields--tablet': tablet}">
      <TextInput label="Full name" placeholder="Jane Doe" v-model:value="name" is-required />
      <TextInput label="Work email" type="email" placeholder="jane@acme.com" v-model:value="email" is-required />
      <div class="full-row">
        <RadioList label="Plan" :value="plan" @change="plan = $event">
          <RadioListItem label="Starter" value="starter" />
          <RadioListItem label="Pro" value="pro" />
          <RadioListItem label="Enterprise" value="enterprise" />
        </RadioList>
      </div>
      <div class="full-row">
        <Switch label="Email me product updates" :value="notify" label-position="start" label-spacing="spread" @change="notify = $event" />
      </div>
      <Button v-if="!tablet" label="Create account" variant="primary" :xstyle="{width: '100%'}" />
    </div>
    <div v-if="tablet" class="actions"><Button label="Create account" variant="primary" /></div>
  </PrototypeScreen>
</template>

<style scoped>
.form-fields { display: flex; flex-direction: column; gap: 16px; }
.form-fields--tablet { display: grid; grid-template-columns: 1fr 1fr; }
.full-row { grid-column: 1 / -1; }
.actions { display: flex; justify-content: flex-end; }
</style>
