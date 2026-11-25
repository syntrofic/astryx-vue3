<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {useLinkify, type LinkifyPattern} from '@syntrofic/core/Link';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const comments = [
  'See https://example.com/spec or email support@example.com.',
  'Fixed by #123, tracking the regression in #456.',
  'No links here, just a plain note.',
];
const issuePattern: LinkifyPattern = {
  pattern: /#(\d+)/g,
  href: match => `https://example.com/issues/${match[1]}`,
};

const Comment = defineComponent({
  props: {text: {type: String, required: true}},
  setup: props => () => h(Text, {type: 'body', color: 'secondary'}, {
    default: () => useLinkify(props.text, {patterns: [issuePattern]}),
  }),
});
</script>

<template>
  <VStack :gap="3" style="width: 100%; max-width: 360px">
    <Comment v-for="comment in comments" :key="comment" :text="comment" />
  </VStack>
</template>
