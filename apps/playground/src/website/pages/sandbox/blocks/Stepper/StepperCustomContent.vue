<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Badge, Banner, Button, Card, Step, Stepper, Text, TextInput} from '@syntrofic/core';

const active = ref(0);
</script>

<template>
  <div style="width: 680px; max-width: 100%">
    <Stepper :active-step="active" orientation="vertical" @step-click="active = $event">
      <Step :step="0" label="Project details" description="Name it and point us at the source" indicator="number">
        <template v-if="active === 0" #default>
          <div style="display: flex; flex-direction: column; gap: 12px">
            <div style="display: flex; flex-wrap: wrap; gap: 12px">
              <div style="flex: 1 1 220px; min-width: 0">
                <TextInput label="Project name" placeholder="My awesome project" value="" width="100%" />
              </div>
              <div style="flex: 1 1 220px; min-width: 0">
                <TextInput label="Repository URL" placeholder="https://github.com/..." value="" width="100%" />
              </div>
            </div>
            <div><Button label="Continue" variant="primary" @click="active = 1" /></div>
          </div>
        </template>
      </Step>
      <Step :step="1" label="Review the build" description="What we detected from your default branch" indicator="number">
        <template v-if="active === 1" #default>
          <div style="display: flex; flex-direction: column; gap: 12px">
            <Card variant="muted" :padding="3">
              <div style="display: flex; flex-direction: column; gap: 8px">
                <div style="display: flex; align-items: center; gap: 8px">
                  <Text type="label">Next.js 15</Text>
                  <Badge variant="success" label="Detected" />
                </div>
                <Text type="supporting">Build command <code>next build</code> · Output <code>.next</code> · Node 20</Text>
              </div>
            </Card>
            <div style="display: flex; gap: 8px">
              <Button label="Back" variant="secondary" @click="active = 0" />
              <Button label="Looks right" variant="primary" @click="active = 2" />
            </div>
          </div>
        </template>
      </Step>
      <Step :step="2" label="Deploy" description="Ships to production" indicator="number">
        <template v-if="active === 2" #default>
          <div style="display: flex; flex-direction: column; gap: 12px">
            <Banner status="info" title="First deploy takes a few minutes"
              description="Later deploys reuse the build cache and finish in under a minute." />
            <div style="display: flex; gap: 8px">
              <Button label="Back" variant="secondary" @click="active = 1" />
              <Button label="Deploy now" variant="primary" @click="active = 3" />
            </div>
          </div>
        </template>
      </Step>
      <Step :step="3" label="Live" indicator="number" />
    </Stepper>
  </div>
</template>
