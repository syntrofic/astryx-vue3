<script setup lang="ts">
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {useToast} from '@syntrofic/core/Toast';
import {settingsIcons} from '../shared/settingsIcons';
import {commitAge, daysAgo} from './repositoryData';

const toast = useToast();
const topics = ['canvas', 'vector-graphics', 'typescript', 'editor', 'svg', '2d-graphics', 'wasm'];
const contributors = [
  'Ada Okafor', 'Bo Lindqvist', 'Cass Moreau', 'Dev Raman', 'Elif Aydın', 'Finn Ashworth',
  'Gia Petrova', 'Hana Sato', 'Ines Duarte', 'Jo Mbeki', 'Kit Nakamura', 'Lena Voss',
];
const aboutLinks = [
  {label: 'Readme', icon: settingsIcons.DocumentIcon},
  {label: 'MIT license', icon: settingsIcons.DocumentIcon},
  {label: 'Code of conduct', icon: settingsIcons.ShieldIcon},
  {label: 'Security policy', icon: settingsIcons.ShieldIcon},
  {label: 'Activity', icon: settingsIcons.SignalIcon},
];
const stats = [
  {label: '12.6k stars', icon: settingsIcons.SparklesIcon},
  {label: '97 watching', icon: settingsIcons.EyeIcon},
  {label: '1.3k forks', icon: settingsIcons.ShareIcon},
];
</script>

<template>
  <VStack :gap="6">
    <VStack :gap="3">
      <Heading :level="3" :accessibility-level="2">About</Heading>
      <Text color="secondary">A small, embeddable vector canvas. Draw shapes, group them, and serialise the result to JSON that round-trips without loss.</Text>
      <Link href="#" is-external-link>canvas-editor.dev</Link>
      <HStack :gap="1" wrap="wrap">
        <Token v-for="topic in topics" :key="topic" size="sm" :label="topic"
          @click="toast({body: `Demo: repositories tagged ${topic} would open here`, uniqueID: `topic-${topic}`})" />
      </HStack>
      <VStack :gap="2">
        <HStack v-for="item in aboutLinks" :key="item.label" :gap="2" v-align="center">
          <Icon v-if="item.icon" :icon="item.icon" size="sm" color="secondary" />
          <Link href="#">{{ item.label }}</Link>
        </HStack>
      </VStack>
      <VStack :gap="2">
        <HStack v-for="item in stats" :key="item.label" :gap="2" v-align="center">
          <Icon v-if="item.icon" :icon="item.icon" size="sm" color="secondary" />
          <Link href="#">{{ item.label }}</Link>
        </HStack>
      </VStack>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3" :accessibility-level="2">Releases</Heading>
      <HStack :gap="2" v-align="center">
        <Icon v-if="settingsIcons.TagIcon" :icon="settingsIcons.TagIcon" size="sm" color="success" />
        <Text weight="bold">v2.4.0</Text>
        <Badge label="Latest" variant="success" />
      </HStack>
      <Text type="supporting" color="secondary">{{ commitAge(daysAgo(11)) }} · 36 releases</Text>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3" :accessibility-level="2">Contributors</Heading>
      <HStack :gap="1" wrap="wrap">
        <Avatar v-for="name in contributors" :key="name" :name="name" :size="32" />
      </HStack>
      <Link href="#">+ 61 contributors</Link>
    </VStack>
  </VStack>
</template>
