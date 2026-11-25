<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';

const authors = ['Ava Chen', 'Liam Okafor', 'Noah Silva', 'Emma Novak'];
const sentence = 'The rollout looks healthy on the canary, but the retry budget on the read path is close to its limit and the dashboard still reads from the old table, so a second pass before Friday would help.';
const comments = Array.from({length: 40}, (_, index) => ({
  id: `comment-${index}`,
  author: authors[index % authors.length]!,
  body: index % 3 === 0 ? `Looks good, ship it (${index + 1}).` : `${sentence} (${index + 1}) ${sentence}`,
  date: `October ${(index % 28) + 1}, 2026 at ${(index % 12) + 1}:05 PM`,
  ago: `${(index % 23) + 1}h`,
}));
const actions = [{label: 'Reply'}, {label: 'Copy link'}, {label: 'Delete', variant: 'destructive' as const}];
const narrow = ref(false);
</script>

<template>
  <VStack :gap="3">
    <HStack :gap="2"><Button label="Resize panel" variant="secondary" :on-click="() => { narrow = !narrow; }" /></HStack>
    <VStack :gap="3" class="perf-comments" :class="{'perf-comments--narrow': narrow}">
      <HStack v-for="comment in comments" :key="comment.id" :gap="2" v-align="start">
        <Avatar :name="comment.author" size="sm" />
        <VStack :gap="0.5" class="perf-comments__body">
          <HStack :gap="2">
            <Text weight="semibold" :max-lines="1">{{ comment.author }}</Text>
            <Tooltip :content="comment.date"><Text type="supporting">{{ comment.ago }}</Text></Tooltip>
          </HStack>
          <Text :max-lines="2">{{ comment.body }}</Text>
        </VStack>
        <MoreMenu label="Comment actions" size="sm" :items="actions" />
      </HStack>
    </VStack>
  </VStack>
</template>

<style scoped>
.perf-comments { inline-size: 560px; max-inline-size: 100%; }
.perf-comments--narrow { inline-size: 320px; }
.perf-comments__body { flex-grow: 1; min-inline-size: 0; }
</style>
