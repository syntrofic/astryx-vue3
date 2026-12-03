<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {RichTextEditor, RichTextEditorToolbar} from '@syntrofic/richtext';
</script>

<template>
  <!-- Official showcase is a 480px field that shrinks with the stage.
       Frozen desktop HTML picked up default Section padding (24px instead
       of the toolbar's 4px) and grew the card by 8px on mobile. -->
  <div style="width: 480px; max-width: 100%;">
    <RichTextEditor
      label="Release notes"
      description="Capture formatted context for your team."
      placeholder="Write an update…"
      size="md"
      :min-height="112">
      <template #toolbar>
        <RichTextEditorToolbar />
      </template>
    </RichTextEditor>
  </div>
</template>
