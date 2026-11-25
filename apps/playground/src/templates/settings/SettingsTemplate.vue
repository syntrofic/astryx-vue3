<script setup lang="ts">
/**
 * 官方模板：`settings`（Settings Form）
 * 来源：`@astryxdesign/cli@0.7.17` → `assets/templates/pages/settings/page.tsx`（283 行）
 *
 * Vue 差异（详见 docs/templates.md）：
 * - Layout 的 ReactNode props → 具名插槽（header / start / content）。
 * - useState → ref；useMediaQuery 复用 core 的 composable（相对路径导入）。
 * - Toast 的 `showToast(...)` 与官方同名同签名。
 */
import {ref, shallowRef} from 'vue';
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Grid} from '@syntrofic/core/Grid';
import {List, ListItem} from '@syntrofic/core/List';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Typeahead} from '@syntrofic/core/Typeahead';
import type {SearchableItem, SearchSource, TypeaheadValue} from '@syntrofic/core/Typeahead';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import {SearchIcon} from '../shared/templateIcons';

// This page is the Profile section; the other items stand for sections an app
// adds, so they demo instead of selecting an empty page.
const CURRENT_NAV = 'Profile';

const NAV_ITEMS = [
  'Profile',
  'Account',
  'Members',
  'Billing',
  'Invoices',
  'API',
];

const SETTINGS_ITEMS: SearchableItem[] = [
  {id: '1', label: 'Username'},
  {id: '2', label: 'First name'},
  {id: '3', label: 'Last name'},
  {id: '4', label: 'Email address'},
  {id: '5', label: 'Change password'},
  {id: '6', label: 'Data Export Access'},
  {id: '7', label: 'Allow Admin to Add Members'},
  {id: '8', label: 'Two-Factor Authentication'},
];

const settingsSearchSource: SearchSource = {
  search: (query: string) =>
    SETTINGS_ITEMS.filter(item =>
      item.label.toLowerCase().includes(query.toLowerCase()),
    ),
  bootstrap: () => SETTINGS_ITEMS,
};

const showToast = useToast();
const isNarrow = useMediaQuery('(max-width: 768px)');
const openNav = (item: string) => {
  if (item === CURRENT_NAV) {
    return;
  }
  // Demo only: replace this toast with navigation to the section's page.
  showToast({
    body: `Demo: ${item} settings would open here`,
    uniqueID: `nav-${item}`,
  });
};

const username = ref('nicol43');
const firstName = ref('Stephanie');
const lastName = ref('Nicol');
const email = ref('stephanie_nicol@mail.com');
const currentPw = ref('password123');
const newPw = ref('password123');
const confirmPw = ref('password123');
const dataExport = ref(false);
const adminMembers = ref(false);
const twoFactor = ref(false);
const searchValue = shallowRef<SearchableItem | null>(null);

function selectSetting(value: TypeaheadValue): void {
  if (typeof value !== 'string') searchValue.value = value;
}
</script>

<template>
  <Layout height="fill" :content-width="1440">
    <template #header>
      <LayoutHeader has-divider>
        <!-- On a narrow screen the search moves under the title instead of squeezing it. -->
        <HStack vAlign="center" wrap="wrap" :gap="2">
          <StackItem size="fill">
            <Heading :level="1">Settings</Heading>
          </StackItem>
          <Typeahead
            label="Search"
            is-label-hidden
            placeholder="Search settings..."
            :search-source="settingsSearchSource"
            :value="searchValue"
            :start-icon="SearchIcon"
            has-entries-on-focus
            @update:value="selectSetting" />
        </HStack>
      </LayoutHeader>
    </template>

    <template v-if="!isNarrow" #start>
      <LayoutPanel :has-divider="false" :width="260" :padding="2">
        <List density="balanced">
          <ListItem
            v-for="item in NAV_ITEMS"
            :key="item"
            :label="item"
            :is-selected="item === CURRENT_NAV"
            :aria-current="item === CURRENT_NAV ? 'page' : undefined"
            @click="openNav(item)" />
        </List>
      </LayoutPanel>
    </template>

    <template #content>
      <LayoutContent role="main" :padding="4">
        <VStack :gap="4">
          <!-- Mobile: the sidebar nav collapses to a horizontal, centered
               tab bar above the content. -->
          <VStack v-if="isNarrow" h-align="center">
            <TabList :value="CURRENT_NAV" @update:value="openNav">
              <Tab v-for="item in NAV_ITEMS" :key="item" :value="item" :label="item" />
            </TabList>
          </VStack>

          <Grid :columns="{minWidth: 320, max: 3}" :gap="10">
            <VStack :gap="1">
              <Heading :level="3" :accessibility-level="2">
                Basic information
              </Heading>
              <Text type="supporting" color="secondary">
                View and update your personal details and account information.
              </Text>
            </VStack>
            <VStack :gap="4">
              <TextInput v-model:value="username" label="Username" />
              <TextInput v-model:value="firstName" label="First name" />
              <TextInput v-model:value="lastName" label="Last name" />
              <TextInput v-model:value="email" label="Email address" />
              <HStack>
                <Button
                  label="Save"
                  variant="primary"
                  @click="
                    showToast({
                      body: 'Demo: your basic information would be saved here',
                      uniqueID: 'save-basic',
                    })
                  " />
              </HStack>
            </VStack>
          </Grid>

          <Divider />

          <Grid :columns="{minWidth: 320, max: 3}" :gap="10">
            <VStack :gap="1">
              <Heading :level="3" :accessibility-level="2">
                Change password
              </Heading>
              <Text type="supporting" color="secondary">
                Update your password to keep your account secure.
              </Text>
            </VStack>
            <VStack :gap="4">
              <TextInput
                v-model:value="currentPw"
                label="Verify current password"
                type="password" />
              <TextInput v-model:value="newPw" label="New password" type="password" />
              <TextInput
                v-model:value="confirmPw"
                label="Confirm password"
                type="password" />
              <HStack>
                <Button
                  label="Save"
                  variant="primary"
                  @click="
                    showToast({
                      body: 'Demo: your new password would be saved here',
                      uniqueID: 'save-password',
                    })
                  " />
              </HStack>
            </VStack>
          </Grid>

          <Divider />

          <Grid :columns="{minWidth: 320, max: 3}" :gap="10">
            <VStack :gap="1">
              <Heading :level="3" :accessibility-level="2">
                Advanced settings
              </Heading>
              <Text type="supporting" color="secondary">
                Configure detailed account preferences and security options.
              </Text>
            </VStack>
            <VStack :gap="5">
              <CheckboxInput
                v-model:value="dataExport"
                label="Data Export Access"
                description="Allow export of personal data and backups." />
              <CheckboxInput
                v-model:value="adminMembers"
                label="Allow Admin to Add Members"
                description="Admins can invite and manage members." />
              <CheckboxInput
                v-model:value="twoFactor"
                label="Enable Two-Factor Authentication"
                description="Require 2FA for added account security." />
              <HStack>
                <Button
                  label="Save"
                  variant="primary"
                  @click="
                    showToast({
                      body: 'Demo: your advanced settings would be saved here',
                      uniqueID: 'save-advanced',
                    })
                  " />
              </HStack>
            </VStack>
          </Grid>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>
