<script setup lang="ts">
import {computed, reactive, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutPanel} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {List, ListItem} from '@syntrofic/core/List';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import {settingsOutlineIcons} from '../shared/settingsIcons';
import {
  CURRENCIES, DEVICE_ROWS, LANGUAGES, LOGIN_ROWS, NAV_ITEMS,
  SECTION_TITLES, SOCIAL_ROWS, TIMEZONES,
} from './sidebarData';

const narrow = useMediaQuery('(max-width: 768px)', false);
const active = ref('Personal information');
const sectionTitles: Record<string, string> = SECTION_TITLES;
const title = computed(() => sectionTitles[active.value] ?? active.value);
const showDetail = ref(false);
const tab = ref('login');
const toast = useToast();
const values = reactive<Record<string, string>>({
  legalName: 'Alex Johnson', preferredName: '', email: 'a***n@example.com', phone: '+1 ***-***-0123',
  address: '', mailingAddress: '', emergencyContact: 'Provided',
  language: 'en-CA', currency: 'CAD', timezone: 'ET',
});
const privacy = reactive<Record<string, boolean>>({
  readReceipts: true, searchEngines: true, showCity: true, showTripType: true,
  showStayLength: true, showServices: true, aiFeatures: true,
});
const personalFields = [
  {key: 'legalName', label: 'Legal name'}, {key: 'preferredName', label: 'Preferred first name'},
  {key: 'email', label: 'Email address'}, {key: 'phone', label: 'Phone number'},
  {key: 'identity', label: 'Identity verification'},
  {key: 'address', label: 'Residential address'}, {key: 'mailingAddress', label: 'Mailing address'},
  {key: 'emergencyContact', label: 'Emergency contact'},
];
const regionalFields = [
  {key: 'language', label: 'Preferred language', options: LANGUAGES},
  {key: 'currency', label: 'Preferred currency', options: CURRENCIES},
  {key: 'timezone', label: 'Time zone', options: TIMEZONES},
];
const fields = computed<{
  key: string; label: string; options?: {value: string; label: string}[];
}[]>(() => active.value === 'Personal information' ? personalFields : regionalFields);
const reviews = [
  {key: 'showCity', label: 'Show my home city and country', description: 'Ex: City and country'},
  {key: 'showTripType', label: 'Show my trip type', description: 'Ex: Stayed with kids or pets'},
  {key: 'showStayLength', label: 'Show my length of stay', description: 'Ex: A few nights, about a week, etc.'},
  {key: 'showServices', label: 'Show my booked services', description: 'Ex: Gourmet brunch or tasting menu'},
];
const privacyNotes = [
  {title: "Why isn't my info shown here?", text: "We're hiding some account details to protect your identity."},
  {title: 'Which details can be edited?', text: "Contact info and personal details can be edited. If this info was used to verify your identity, you'll need to get verified again the next time you book—or to continue hosting."},
  {title: 'What info is shared with others?', text: 'We only release contact information after a reservation is confirmed.'},
];
const loginGroups = [
  {title: 'Login', rows: LOGIN_ROWS}, {title: 'Social accounts', rows: SOCIAL_ROWS},
];
const editing = ref<string | null>(null);
const draft = ref('');
const navigation = [...NAV_ITEMS, {label: 'Professional hosting tools', icon: 'WrenchIcon'}];

function select(label: string): void {
  if (!Object.hasOwn(sectionTitles, label)) {
    demo(label === 'Professional hosting tools'
      ? 'professional hosting tools would open here'
      : `${label} settings would open here`, label);
    return;
  }
  active.value = label;
  showDetail.value = true;
  editing.value = null;
}
function demo(body: string, id = body): void {
  toast({body: `Demo: ${body}`, uniqueID: id});
}
function openEdit(key: string): void {
  editing.value = key;
  draft.value = values[key] ?? '';
}
function saveEdit(): void {
  if (editing.value != null) values[editing.value] = draft.value;
  editing.value = null;
}
function fieldValue(field: (typeof fields.value)[number]): string {
  if (field.key === 'identity') return 'Verified';
  return field.options?.find(option => option.value === values[field.key])?.label
    ?? (values[field.key] || 'Not provided');
}
</script>

<template>
  <Layout height="fill" :content-width="1200" class="settings-sidebar">
    <template v-if="!narrow" #start>
      <LayoutPanel has-divider :padding="0">
        <VStack :gap="4" class="settings-sidebar__navigation">
          <Heading :level="2" :accessibility-level="1">Account settings</Heading>
          <List density="spacious">
            <ListItem v-for="item in navigation" :key="item.label" :label="item.label"
              :is-selected="item.label === active" :aria-current="item.label === active ? 'page' : undefined"
              @click="select(item.label)">
              <template #start><Icon :icon="settingsOutlineIcons[item.icon] ?? 'info'" /></template>
            </ListItem>
          </List>
        </VStack>
      </LayoutPanel>
    </template>
    <template #content>
      <LayoutContent role="region" aria-label="Account settings" :padding="4">
        <VStack v-if="narrow && !showDetail" :gap="4" class="settings-sidebar__navigation">
          <Heading :level="2" :accessibility-level="1">Account settings</Heading>
          <List density="spacious">
            <ListItem v-for="item in navigation" :key="item.label" :label="item.label" @click="select(item.label)">
              <template #start><Icon :icon="settingsOutlineIcons[item.icon] ?? 'info'" /></template>
              <template #end><Icon icon="chevronRight" size="sm" color="secondary" /></template>
            </ListItem>
          </List>
        </VStack>
        <VStack v-else :gap="6" class="settings-sidebar__detail">
          <HStack :gap="2" v-align="center">
            <Button v-if="narrow" label="Back to Account settings" variant="ghost" size="sm"
              is-icon-only @click="showDetail = false">
              <template #icon><Icon icon="chevronLeft" size="sm" /></template>
            </Button>
            <Heading :level="2" :accessibility-level="narrow ? 1 : 2">{{ title }}</Heading>
          </HStack>

          <template v-if="active === 'Personal information' || active === 'Languages & currency'">
            <VStack :gap="0">
              <template v-for="field in fields" :key="field.key">
                <VStack v-if="editing === field.key" :gap="4" class="settings-sidebar__row">
                  <Text type="body" weight="semibold">{{ field.label }}</Text>
                  <Selector v-if="field.options" :label="field.label" :options="field.options"
                    is-label-hidden size="lg" :value="draft"
                    @update:value="draft = $event ?? ''" />
                  <TextInput v-else v-model:value="draft" :label="field.label" is-label-hidden />
                  <HStack :gap="2">
                    <Button label="Save" variant="primary" @click="saveEdit" />
                    <Button label="Cancel" variant="ghost" @click="editing = null" />
                  </HStack>
                </VStack>
                <HStack v-else h-align="between" v-align="start" class="settings-sidebar__row">
                  <VStack :gap="0">
                    <Text type="body" weight="semibold">{{ field.label }}</Text>
                    <Text type="supporting" color="secondary">{{ fieldValue(field) }}</Text>
                  </VStack>
                  <Link v-if="field.key !== 'identity'" href="#" @click.prevent="openEdit(field.key)">Edit</Link>
                </HStack>
                <Divider />
              </template>
            </VStack>
            <Card v-if="active === 'Personal information'" :padding="4">
              <VStack :gap="4">
                <template v-for="(note, index) in privacyNotes" :key="note.title">
                  <Divider v-if="index" />
                  <VStack :gap="0">
                    <Text type="body" weight="semibold">{{ note.title }}</Text>
                    <Text type="supporting" color="secondary">{{ note.text }}</Text>
                  </VStack>
                </template>
              </VStack>
            </Card>
          </template>

          <template v-else-if="active === 'Login & security'">
            <TabList v-model:value="tab" has-divider>
              <Tab value="login" label="Login" />
              <Tab value="shared" label="Shared access" />
            </TabList>
            <VStack v-if="tab === 'login'" :gap="8">
              <VStack v-for="group in loginGroups" :key="group.title" :gap="0">
                <Heading :level="3">{{ group.title }}</Heading>
                <Divider />
                <HStack v-for="row in group.rows" :key="row.label" h-align="between" class="settings-sidebar__row">
                  <VStack :gap="0">
                    <Text type="body" weight="semibold">{{ row.label }}</Text>
                    <Text type="supporting" color="secondary">{{ row.value }}</Text>
                  </VStack>
                  <Link href="#" @click.prevent="demo(`${row.action} would open here`)">{{ row.action }}</Link>
                </HStack>
                <Divider />
              </VStack>
              <VStack :gap="0">
                <Heading :level="3">Device history</Heading>
                <Divider />
                <HStack v-for="device in DEVICE_ROWS" :key="device.location" :gap="3" h-align="between" class="settings-sidebar__row">
                  <VStack :gap="0">
                    <HStack :gap="2" v-align="center">
                      <Text type="body" weight="semibold">{{ device.label }}</Text>
                      <Badge v-if="device.badge" :label="device.badge" />
                    </HStack>
                    <Text type="supporting" color="secondary">{{ device.location }}</Text>
                  </VStack>
                  <Link v-if="device.action" href="#" @click.prevent="demo('logging out would start here')">{{ device.action }}</Link>
                </HStack>
                <Divider />
              </VStack>
              <VStack :gap="0">
                <Heading :level="3">Account</Heading>
                <Divider />
                <HStack h-align="between" class="settings-sidebar__row">
                  <VStack :gap="0">
                    <Text type="body" weight="semibold">Deactivate your account</Text>
                    <Text type="supporting" color="secondary">This action cannot be undone</Text>
                  </VStack>
                  <Link href="#" @click.prevent="demo('account deactivation would start here')">Deactivate</Link>
                </HStack>
                <Divider />
              </VStack>
            </VStack>
            <VStack v-else :gap="4">
              <Heading :level="3">Shared access</Heading>
              <Divider />
              <Text type="body" color="secondary">
                Review each request carefully before approving access. We'll email your employee or co-worker
                a 4-digit code that lets them log into your account with their trusted device.
              </Text>
              <Card variant="muted">
                <VStack :gap="1">
                  <Text type="body" weight="bold">Adding devices from people you trust</Text>
                  <Text type="body" color="secondary">
                    When you approve a request, you grant someone full access to your account.
                    They'll be able to change reservations and send messages on your behalf.
                  </Text>
                </VStack>
              </Card>
            </VStack>
          </template>

          <VStack v-else :gap="8">
            <VStack :gap="0">
              <Heading :level="3">Messages</Heading>
              <Switch
                :value="Boolean(privacy.readReceipts)" label="Show people when I've read their messages."
                label-position="start" label-spacing="spread" class="settings-sidebar__row"
                @update:value="privacy.readReceipts = $event" />
              <HStack h-align="between" class="settings-sidebar__row">
                <Text type="body" weight="semibold">Blocked people</Text>
                <Link href="#" @click.prevent="demo('blocked people would appear here')">View</Link>
              </HStack>
              <Divider />
            </VStack>
            <VStack :gap="0">
              <Heading :level="3">Listings</Heading>
              <Switch
                :value="Boolean(privacy.searchEngines)" label="Include my listing(s) in search engines"
                description="Turning this on means search engines, like Google, will display your listing page(s) in search results."
                label-position="start" label-spacing="spread" class="settings-sidebar__row"
                @update:value="privacy.searchEngines = $event" />
              <Divider />
            </VStack>
            <VStack :gap="4">
              <Heading :level="3">Reviews</Heading>
              <Text type="supporting" color="secondary">
                Choose what's shared when you write a review.
                <Link href="#" type="supporting" @click.prevent="demo('review settings help would open here')">Learn more</Link>
              </Text>
              <Switch v-for="review in reviews" :key="review.key" :value="Boolean(privacy[review.key])"
                :label="review.label" :description="review.description" label-position="start" label-spacing="spread"
                @update:value="privacy[review.key] = $event" />
              <Divider />
            </VStack>
            <VStack :gap="4">
              <Heading :level="3">Data privacy</Heading>
              <Card><HStack h-align="between">
                <Text type="body">Request my personal data</Text>
                <Link href="#" @click.prevent="demo('a data request would start here')">Request</Link>
              </HStack></Card>
              <Switch
                :value="Boolean(privacy.aiFeatures)" label="Help improve AI-powered features"
                description="When this is on, we use your data to develop and improve AI models."
                label-position="start" label-spacing="spread" @update:value="privacy.aiFeatures = $event" />
              <Card><HStack h-align="between">
                <Text type="body">Delete my account</Text>
                <Link href="#" @click.prevent="demo('deleting your account would start here')">Delete</Link>
              </HStack></Card>
              <Card variant="muted">
                <VStack :gap="0">
                  <Text type="body" weight="bold">Committed to privacy</Text>
                  <Text type="supporting" color="secondary">
                    We're committed to keeping your data protected. See details in our
                    <Link href="#" type="supporting" @click.prevent="demo('the privacy policy would open here')">Privacy Policy</Link>.
                  </Text>
                </VStack>
              </Card>
            </VStack>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.settings-sidebar { min-block-size: 100%; }
.settings-sidebar__navigation { padding: var(--spacing-4) var(--spacing-3); }
.settings-sidebar__navigation :first-child { margin-inline: var(--spacing-2); }
.settings-sidebar__row { padding-block: var(--spacing-4); }
.settings-sidebar__detail { min-inline-size: 0; }
</style>
