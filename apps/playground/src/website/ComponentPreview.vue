<script setup lang="ts">
/**
 * 组件缩略预览：官网 Components 页每个卡片里的 live preview。
 *
 * 已有手写示例优先；其余预览从库的 fixtures 和本地组件组合加载。
 */
import {defineAsyncComponent, ref} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {Kbd} from '@syntrofic/core/Kbd';
import {Link} from '@syntrofic/core/Link';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Slider} from '@syntrofic/core/Slider';
import {Spinner} from '@syntrofic/core/Spinner';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Switch} from '@syntrofic/core/Switch';
import {Table} from '@syntrofic/core/Table';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Token} from '@syntrofic/core/Token';

defineProps<{name: string}>();
const FixturePreview = defineAsyncComponent(() => import('./FixturePreview.vue'));

const check = ref(true);
const check2 = ref(false);
const checked = ref(true);
const radio = ref('pro');
const segment = ref('grid');
const tab = ref('overview');
const text = ref('Astryx');
const area = ref('A design system that adapts to your workflow.');
const number = ref(3);
const slider = ref(40);
const select = ref('Design');
const selectOptions = ['Design', 'Engineering', 'Content'];

const tableData = [
  {id: '1', name: 'Ada', role: 'Engineer'},
  {id: '2', name: 'Lin', role: 'Designer'},
];
const tableColumns = [
  {key: 'name', header: 'Name'},
  {key: 'role', header: 'Role'},
];
</script>

<template>
  <!-- Action -->
  <HStack v-if="name === 'Button'" :gap="2" wrap="wrap" h-align="center">
    <Button label="Primary" variant="primary" size="sm" />
    <Button label="Secondary" variant="secondary" size="sm" />
    <Button label="Ghost" variant="ghost" size="sm" />
  </HStack>

  <HStack v-else-if="name === 'IconButton'" :gap="2">
    <Button label="Search" variant="ghost" size="sm" is-icon-only>
      <template #icon><Icon icon="search" size="sm" /></template>
    </Button>
    <Button label="Settings" variant="secondary" size="sm" is-icon-only>
      <template #icon><Icon icon="wrench" size="sm" /></template>
    </Button>
  </HStack>

  <HStack v-else-if="name === 'Badge'" :gap="2" wrap="wrap" h-align="center">
    <Badge label="New" variant="blue" />
    <Badge label="Beta" />
    <Badge label="3" variant="gray" />
  </HStack>

  <Banner
    v-else-if="name === 'Banner'"
    status="info"
    title="Heads up"
    description="A message for the whole page." />

  <HStack v-else-if="name === 'Divider'" width="100%" :gap="2" vAlign="center">
    <Text type="supporting" color="secondary">Left</Text>
    <Divider />
    <Text type="supporting" color="secondary">Right</Text>
  </HStack>

  <VStack v-else-if="name === 'ProgressBar'" :gap="3" width="100%">
    <ProgressBar :value="64" label="Upload" />
    <ProgressBar :value="32" label="Sync" variant="success" />
  </VStack>

  <HStack v-else-if="name === 'Spinner'" :gap="3" vAlign="center">
    <Spinner size="sm" />
    <Spinner />
  </HStack>

  <HStack v-else-if="name === 'StatusDot'" :gap="3" vAlign="center">
    <StatusDot variant="success" label="Online" />
    <StatusDot variant="warning" label="Away" />
    <StatusDot variant="error" label="Offline" />
  </HStack>

  <Skeleton v-else-if="name === 'Skeleton'" width="100%" :height="40" />

  <HStack v-else-if="name === 'Avatar'" :gap="3" vAlign="center">
    <Avatar name="Ada Lovelace" size="sm" />
    <Avatar name="Lin Chen" size="sm" shape="rounded" />
    <Avatar name="Meta" size="sm" shape="square" />
  </HStack>

  <HStack v-else-if="name === 'Token'" :gap="2" wrap="wrap">
    <Token label="design" />
    <Token label="urgent" color="red" />
    <Token label="docs" />
  </HStack>

  <HStack v-else-if="name === 'Kbd'" :gap="2" vAlign="center">
    <Kbd keys="mod+k" />
    <Text type="supporting" color="secondary">to search</Text>
  </HStack>

  <Link v-else-if="name === 'Link'" href="#/components">Documentation</Link>

  <Heading v-else-if="name === 'Heading'" :level="3" :accessibility-level="3">
    Section title
  </Heading>

  <Text v-else-if="name === 'Text'" type="body" color="secondary">
    The quick brown fox jumps over the lazy dog.
  </Text>

  <VStack v-else-if="name === 'Code'" :gap="1">
    <Text type="code">const astryx = createTheme();</Text>
  </VStack>

  <VStack v-else-if="name === 'Blockquote'" :gap="1">
    <Text type="body" color="secondary">“Design is how it works.”</Text>
  </VStack>

  <!-- Containers -->
  <Card v-else-if="name === 'Card'" :padding="4" width="100%">
    <VStack :gap="1">
      <Text type="body" weight="semibold">Card title</Text>
      <Text type="supporting" color="secondary">Supporting copy inside a card.</Text>
    </VStack>
  </Card>

  <Card v-else-if="name === 'ClickableCard'" :padding="4" width="100%">
    <Text type="body">Clickable card</Text>
  </Card>

  <VStack v-else-if="name === 'Section'" :gap="2" width="100%">
    <Heading :level="4" :accessibility-level="4">Section</Heading>
    <Text type="supporting" color="secondary">A section groups content.</Text>
  </VStack>

  <Center v-else-if="name === 'Center'" :min-height="80" width="100%">
    <Text type="supporting" color="secondary">Centered</Text>
  </Center>

  <VStack v-else-if="name === 'Grid'" :gap="1" width="100%">
    <Grid :columns="3" :gap="1">
      <div v-for="i in 6" :key="i" class="s-preview-box" />
    </Grid>
  </VStack>

  <HStack v-else-if="name === 'Stack' || name === 'HStack' || name === 'VStack'" :gap="1">
    <div class="s-preview-box s-preview-box--sm" />
    <div class="s-preview-box s-preview-box--sm" />
    <div class="s-preview-box s-preview-box--sm" />
  </HStack>

  <AspectRatio v-else-if="name === 'AspectRatio'" ratio="16 / 9" width="100%">
    <div class="s-preview-box" style="width: 100%; height: 100%" />
  </AspectRatio>

  <VStack v-else-if="name === 'List'" :gap="1" width="100%">
    <List density="compact">
      <ListItem label="Inbox" is-selected />
      <ListItem label="Drafts" />
    </List>
  </VStack>

  <MetadataList
    v-else-if="name === 'MetadataList'"
    :columns="1"
    :label="{position: 'start'}">
    <MetadataListItem label="Status">Active</MetadataListItem>
    <MetadataListItem label="Owner">Ada</MetadataListItem>
  </MetadataList>

  <!-- Form controls -->
  <VStack v-else-if="name === 'TextInput'" :gap="2" width="100%">
    <TextInput v-model:value="text" label="Name" />
  </VStack>

  <VStack v-else-if="name === 'TextArea'" :gap="2" width="100%">
    <TextArea v-model:value="area" label="Description" :rows="2" />
  </VStack>

  <VStack v-else-if="name === 'NumberInput'" :gap="2" width="100%">
    <NumberInput v-model:value="number" label="Quantity" />
  </VStack>

  <VStack v-else-if="name === 'Selector'" :gap="2" width="100%">
    <Selector v-model:value="select" label="Team" :options="selectOptions" />
  </VStack>

  <HStack v-else-if="name === 'CheckboxInput'" :gap="3" wrap="wrap">
    <CheckboxInput v-model:value="check" label="Notifications" />
    <CheckboxInput v-model:value="check2" label="Marketing" />
  </HStack>

  <RadioList
    v-else-if="name === 'RadioList'"
    v-model:value="radio"
    label="Plan"
    orientation="horizontal"
    size="sm">
    <RadioListItem label="Free" value="free" />
    <RadioListItem label="Pro" value="pro" />
  </RadioList>

  <HStack v-else-if="name === 'Switch'" :gap="3">
    <Switch v-model:value="checked" label="Enabled" />
    <Switch :value="false" label="Disabled" is-disabled />
  </HStack>

  <VStack v-else-if="name === 'Slider'" :gap="2" width="100%">
    <Slider v-model:value="slider" label="Volume" />
  </VStack>

  <!-- Navigation -->
  <TabList
    v-else-if="name === 'TabList' || name === 'Tab'"
    :value="tab"
    @update:value="tab = $event">
    <Tab value="overview" label="Overview" />
    <Tab value="activity" label="Activity" />
  </TabList>

  <SegmentedControl
    v-else-if="name === 'SegmentedControl'"
    v-model:value="segment"
    label="View">
    <SegmentedControlItem value="grid" label="Grid" />
    <SegmentedControlItem value="list" label="List" />
  </SegmentedControl>

  <!-- Table & List -->
  <Table
    v-else-if="name === 'Table'"
    :data="tableData"
    :columns="tableColumns"
    id-key="id"
    density="compact"
    :dividers="'rows'" />

  <FixturePreview v-else :key="name" :name="name" />
</template>
