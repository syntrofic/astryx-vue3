<script setup lang="ts">
import {Collapsible} from '@syntrofic/core/Collapsible';
import {Link} from '@syntrofic/core/Link';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

withDefaults(defineProps<{sectionLevel?: 2 | 3}>(), {sectionLevel: 2});
const customer = [
  ['Name', 'Jane Doe'], ['Address', '321 Smith Road, CA 38238'], ['Phone', '234-'],
  ['Email', 'janedoe@email.com'], ['Billing Address', 'Same as shipping address'],
] as const;
</script>

<template>
  <VStack :gap="4">
    <Collapsible>
      <template #trigger><Heading :level="4" :accessibility-level="sectionLevel">Notes</Heading></template>
      <Text type="body">
        Customer is a repeat buyer — 3rd order this quarter. Prefers snow and oat glazes. Requested gift wrapping
        for the mug set. Ships to a residential address in CA.
        <Link href="#" color="secondary" @click.prevent>Show more</Link>
      </Text>
    </Collapsible>
    <Collapsible>
      <template #trigger><Heading :level="4" :accessibility-level="sectionLevel">Customer</Heading></template>
      <MetadataList>
        <MetadataListItem v-for="[label, value] in customer" :key="label" :label="label">{{ value }}</MetadataListItem>
      </MetadataList>
    </Collapsible>
    <Collapsible>
      <template #trigger><Heading :level="4" :accessibility-level="sectionLevel">Fraud Analysis</Heading></template>
      <VStack :gap="1">
        <ProgressBar label="Risk level" :value="15" variant="success" is-label-hidden />
        <Text type="body">Recommendation: Fulfill order</Text>
        <Text type="body">There is a low chance that you will receive a chargeback on this order.</Text>
      </VStack>
    </Collapsible>
  </VStack>
</template>
