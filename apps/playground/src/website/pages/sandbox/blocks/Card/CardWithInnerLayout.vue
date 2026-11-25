<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {HStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const toast = useToast();
</script>

<template>
  <Card :width="380" max-width="100%">
    <Layout>
      <template #header>
        <LayoutHeader has-divider><Heading :level="3">Edit Profile</Heading></LayoutHeader>
      </template>
      <template #content>
        <LayoutContent>
          <Text type="body" color="secondary">Update your display name, bio, and profile photo. Changes are saved immediately.</Text>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter has-divider>
          <HStack :gap="2" h-align="end">
            <Button label="Cancel" variant="ghost" :on-click="() => toast({body: 'Demo: your edits would be discarded here'})" />
            <Button label="Save changes" variant="primary" :on-click="() => toast({body: 'Demo: your profile changes would be saved here'})" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>
  </Card>
</template>
