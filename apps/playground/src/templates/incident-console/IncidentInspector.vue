<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {NEXT_ACTION_LABEL, SEVERITY_DOT, STATUS_LABEL, STATUS_TOKEN_COLOR, type Incident} from './incidentData';

defineProps<{incident: Incident}>();
defineEmits<{advance: [id: string]; escalate: [incident: Incident]}>();
</script>

<template>
  <VStack :gap="4">
    <VStack :gap="2">
      <HStack :gap="2" v-align="center">
        <StatusDot :variant="SEVERITY_DOT[incident.severity]" :label="incident.severity.toUpperCase()" />
        <Text type="supporting" color="secondary">{{ incident.id }}</Text>
        <Token size="sm" :color="STATUS_TOKEN_COLOR[incident.status]" :label="STATUS_LABEL[incident.status]" />
      </HStack>
      <Heading :level="2">{{ incident.title }}</Heading>
    </VStack>
    <HStack :gap="2">
      <Button :label="NEXT_ACTION_LABEL[incident.status]" size="sm" @click="$emit('advance', incident.id)" />
      <Button label="Escalate" variant="secondary" size="sm" @click="$emit('escalate', incident)" />
    </HStack>
    <Divider />
    <MetadataList columns="single" :label="{position: 'start', width: 96}">
      <MetadataListItem label="Service"><Text>{{ incident.service }}</Text></MetadataListItem>
      <MetadataListItem label="Severity"><Text>{{ incident.severity.toUpperCase() }}</Text></MetadataListItem>
      <MetadataListItem label="Commander"><Text>{{ incident.commander }}</Text></MetadataListItem>
      <MetadataListItem label="Started"><Timestamp :value="incident.startedAt" format="date_time" /></MetadataListItem>
      <MetadataListItem label="Impact"><Text>{{ incident.impact }}</Text></MetadataListItem>
    </MetadataList>
    <Divider />
    <VStack :gap="2">
      <Heading :level="3">Timeline</Heading>
      <List density="compact">
        <ListItem v-for="event in incident.timeline" :key="event.at + '-' + event.label" :label="event.label" :description="event.detail">
          <template #end><Timestamp :value="event.at" format="time" color="secondary" /></template>
        </ListItem>
      </List>
    </VStack>
  </VStack>
</template>
