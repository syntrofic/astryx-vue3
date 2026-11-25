<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Button} from '@syntrofic/core/Button';
import {Heading, Text} from '@syntrofic/core/Text';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Avatar} from '@syntrofic/core/Avatar';
import {Divider} from '@syntrofic/core/Divider';
import {TextInput} from '@syntrofic/core/TextInput';
import {Switch} from '@syntrofic/core/Switch';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Spinner} from '@syntrofic/core/Spinner';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {Token} from '@syntrofic/core/Token';

const brightness = ref(65);
const colorTemp = ref(45);
const selectAll = ref(false);
const showRemovable = ref(true);
const txnAlerts = ref(true);
const secAlerts = ref(false);
const goalMilestones = ref(false);
const marketUpdates = ref(false);
const spotifyUrl = ref('spotify.com/artist/3i..2k');
const igHandle = ref('@julianduryea_music');
const scUrl = ref('soundcloud.com/username');
const website = ref('https://yoursite.com');
const inputOption = ref('Option A');
</script>

<template>
  <!-- Front Door (Smart Home) -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__row">
          <VStack :gap="0">
            <Heading :level="3">Front Door</Heading>
            <Text type="supporting" color="secondary">Smart Lock Pro</Text>
          </VStack>
          <HStack :gap="2" v-align="center">
            <Text type="supporting">Locked</Text>
            <StatusDot variant="success" label="Locked" />
          </HStack>
        </div>
        <div class="card-examples__placeholder">
          <Badge label="Live" variant="error" />
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Stock Holdings -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <TextInput label="Search holdings" placeholder="Search holdings or tickers..." default-value="" />
        <HStack :gap="3">
          <Token label="Stocks" />
          <Token label="ETFs" />
          <Token label="REITs" />
        </HStack>
        <Divider />
        <div v-for="(s, i) in [ { ticker: 'VOO', name: 'Vanguard S&amp;P 500 ETF', info: '112 SHARES · JAN 2021', type: 'ETF', value: '$48,230.40', }, { ticker: 'VIG', name: 'Vanguard Dividend Appreciation', info: '450 SHARES · MAR 2022', type: 'ETF', value: '$26,033.79', }, { ticker: 'AAPL', name: 'Apple Inc.', info: '85 SHARES · NOV 2020', type: 'Stock', value: '$18,488.90', }, { ticker: 'O', name: 'Realty Income Corp', info: '320 SHARES · JUN 2023', type: 'REIT', value: '$15,136.59', }, ]" :key="i">
          <div class="card-examples__row">
            <HStack :gap="3" v-align="center">
              <Avatar :name="s.ticker" size="md" />
              <VStack :gap="0">
                <Text type="body" weight="bold">{{ s.name }}</Text>
                <Text type="supporting" color="secondary">{{ s.info }}</Text>
              </VStack>
            </HStack>
            <VStack :gap="0" style="align-items: flex-end">
              <Text type="supporting" color="secondary">{{ s.type }}</Text>
              <Text type="body" weight="bold">{{ s.value }}</Text>
            </VStack>
          </div>
          <Divider v-if="i < 3" />
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Kitchen Island (Smart Home) -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Kitchen Island</Heading>
          <Switch label="On" :default-value="true" />
        </div>
        <Text type="supporting" color="secondary">Hue Color Ambient</Text>
        <HStack :gap="2">
          <Token v-for="m in ['Cooking', 'Dining', 'Nightlight', 'Focus']" :key="m" :label="m" />
        </HStack>
        <Slider label="Brightness" :value="brightness" @update:value="value => { if (typeof value === 'number') brightness = value; }" />
        <Slider label="Color Temp" :value="colorTemp" @update:value="value => { if (typeof value === 'number') colorTemp = value; }" />
      </VStack>
    </Card>
  </div>

  <!-- Living Room (Smart Home) -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Living Room</Heading>
        <Text type="supporting" color="secondary">Roller Shades</Text>
        <div class="card-examples__placeholder" style="height: 100px" />
        <Slider label="Position" :default-value="50" />
        <HStack :gap="3">
          <Button label="Open" variant="ghost" size="sm" />
          <Button label="Half" variant="ghost" size="sm" />
          <Button label="Closed" variant="ghost" size="sm" />
        </HStack>
      </VStack>
    </Card>
  </div>

  <!-- Social Links -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Social Links</Heading>
        <TextInput label="Spotify Artist URL" v-model:value="spotifyUrl" />
        <TextInput label="Instagram Handle" v-model:value="igHandle" />
        <TextInput label="SoundCloud URL" v-model:value="scUrl" />
        <TextInput label="Website" v-model:value="website" />
        <HStack :gap="3">
          <Button label="Discard" variant="ghost" />
          <Button label="Save Changes" variant="primary" />
        </HStack>
      </VStack>
    </Card>
  </div>

  <!-- Notifications -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Notifications</Heading>
        <Text type="supporting" color="secondary">Choose what you want to be notified about.</Text>
        <CheckboxInput label="Select all" :value="selectAll" :on-change="value => { selectAll = value; }" />
        <Divider />
        <CheckboxInput label="Transaction alerts" :value="txnAlerts" :on-change="value => { txnAlerts = value; }" />
        <Text type="supporting" color="secondary">Deposits, withdrawals, and transfers.</Text>
        <CheckboxInput label="Security alerts" :value="secAlerts" :on-change="value => { secAlerts = value; }" />
        <Text type="supporting" color="secondary">Login attempts and account changes.</Text>
        <CheckboxInput label="Goal milestones" :value="goalMilestones" :on-change="value => { goalMilestones = value; }" />
        <Text type="supporting" color="secondary">Updates at 25%, 50%, 75%, and 100%.</Text>
        <CheckboxInput label="Market updates" :value="marketUpdates" :on-change="value => { marketUpdates = value; }" />
        <Text type="supporting" color="secondary">Daily portfolio summary and price alerts.</Text>
        <Button label="Save Preferences" variant="primary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Syncing Accounts -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <HStack :gap="3" v-align="center">
          <Spinner size="sm" />
          <VStack :gap="1">
            <Heading :level="3">Syncing your accounts</Heading>
            <Text type="supporting" color="secondary">
              We&apos;re pulling in your latest transactions. This usually takes a few seconds.
            </Text>
          </VStack>
        </HStack>
        <Button label="Cancel" variant="ghost" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Badges & Tokens -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Badges & Tokens</Heading>
        <Divider />
        <VStack :gap="3">
          <Text type="supporting" color="secondary">Badge Variants</Text>
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Badge label="Default" />
            <Badge label="Info" variant="info" />
            <Badge label="Success" variant="success" />
            <Badge label="Warning" variant="warning" />
            <Badge label="Error" variant="error" />
          </HStack>
          <Divider />
          <Text type="supporting" color="secondary">Tokens</Text>
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Token label="Default" />
            <Token label="Blue" color="blue" />
            <Token label="Green" color="green" />
            <Token label="Red" color="red" />
            <Token label="Orange" color="orange" />
            <Token label="Purple" color="purple" />
            <Token label="Pink" color="pink" />
            <Token label="Gray" color="gray" />
          </HStack>
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Token v-if="showRemovable" label="Removable" :on-remove="() => { showRemovable = false; }" />
            <Token label="Clickable" :on-click="() => {}" />
            <Token label="Disabled" is-disabled />
          </HStack>
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Input Components -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Input Components</Heading>
        <Divider />
        <VStack :gap="4">
          <HStack :gap="4" wrap="wrap">
            <TextInput label="Default" placeholder="Enter text..." default-value="" />
            <TextInput label="With value" default-value="Hello world" />
            <TextInput label="Disabled" value="Can't edit" is-disabled />
          </HStack>
          <HStack :gap="4" wrap="wrap">
            <TextInput label="Error state" :status="{type: 'error', message: 'This field is required'}" default-value="" />
            <TextInput label="Success state" :status="{type: 'success', message: 'Looks good!'}" default-value="Valid input" />
            <TextInput label="With placeholder" placeholder="Enter email..." default-value="" />
          </HStack>
          <Divider />
          <Text type="supporting" color="secondary">Selector</Text>
          <HStack :gap="4" wrap="wrap">
            <Selector label="Choose option" :options="['Option A', 'Option B', 'Option C'].map(value => ({value, label: value}))" :value="inputOption" @update:value="value => { if (value !== null) inputOption = value; }" />
            <Selector label="Disabled" :options="['Locked'].map(value => ({value, label: value}))" value="Locked" is-disabled />
          </HStack>
          <Divider />
          <Text type="supporting" color="secondary">Slider</Text>
          <Slider label="Volume" :default-value="65" />
          <Divider />
          <Text type="supporting" color="secondary">Toggle Controls</Text>
          <HStack :gap="6" v-align="center" wrap="wrap">
            <Switch label="On" :default-value="true" />
            <Switch label="Off" :default-value="false" />
            <Switch label="Disabled on" :value="true" is-disabled />
            <Switch label="Disabled off" :value="false" is-disabled />
          </HStack>
          <Divider />
          <Text type="supporting" color="secondary">Checkbox</Text>
          <HStack :gap="6" wrap="wrap">
            <CheckboxInput label="Checked" :default-value="true" />
            <CheckboxInput label="Unchecked" :default-value="false" />
            <CheckboxInput label="Checked disabled" :value="true" is-disabled />
            <CheckboxInput label="Unchecked disabled" :value="false" is-disabled />
          </HStack>
          <Divider />
          <Text type="supporting" color="secondary">Radio</Text>
          <RadioList label="Radio" default-value="a">
            <RadioListItem value="a" label="Choice A" />
            <RadioListItem value="b" label="Choice B" />
            <RadioListItem value="c" label="Choice C (disabled)" is-disabled />
          </RadioList>
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Button Variants -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Button Variants</Heading>
        <Divider />
        <VStack :gap="3">
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Primary</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" variant="primary" size="sm" />
              <Button label="Medium" variant="primary" size="md" />
              <Button label="Large" variant="primary" size="lg" />
              <Button label="Disabled" variant="primary" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Secondary</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" variant="secondary" size="sm" />
              <Button label="Medium" variant="secondary" size="md" />
              <Button label="Large" variant="secondary" size="lg" />
              <Button label="Disabled" variant="secondary" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Destructive</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" variant="destructive" size="sm" />
              <Button label="Medium" variant="destructive" size="md" />
              <Button label="Large" variant="destructive" size="lg" />
              <Button label="Disabled" variant="destructive" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Ghost</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" variant="ghost" size="sm" />
              <Button label="Medium" variant="ghost" size="md" />
              <Button label="Large" variant="ghost" size="lg" />
              <Button label="Disabled" variant="ghost" is-disabled />
            </HStack>
          </VStack>
          <Divider />
          <Text type="supporting" color="secondary">Theme-specific variants (Meta)</Text>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Primary Muted</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" :variant="'primary-muted' as never" size="sm" />
              <Button label="Medium" :variant="'primary-muted' as never" size="md" />
              <Button label="Large" :variant="'primary-muted' as never" size="lg" />
              <Button label="Disabled" :variant="'primary-muted' as never" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Destructive Muted</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" :variant="'destructive-muted' as never" size="sm" />
              <Button label="Medium" :variant="'destructive-muted' as never" size="md" />
              <Button label="Large" :variant="'destructive-muted' as never" size="lg" />
              <Button label="Disabled" :variant="'destructive-muted' as never" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Primary Outline</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" :variant="'primary-outline' as never" size="sm" />
              <Button label="Medium" :variant="'primary-outline' as never" size="md" />
              <Button label="Large" :variant="'primary-outline' as never" size="lg" />
              <Button label="Disabled" :variant="'primary-outline' as never" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Secondary Outline</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" :variant="'secondary-outline' as never" size="sm" />
              <Button label="Medium" :variant="'secondary-outline' as never" size="md" />
              <Button label="Large" :variant="'secondary-outline' as never" size="lg" />
              <Button label="Disabled" :variant="'secondary-outline' as never" is-disabled />
            </HStack>
          </VStack>
          <VStack :gap="1">
            <Text type="supporting" color="secondary">Destructive Outline</Text>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Button label="Small" :variant="'destructive-outline' as never" size="sm" />
              <Button label="Medium" :variant="'destructive-outline' as never" size="md" />
              <Button label="Large" :variant="'destructive-outline' as never" size="lg" />
              <Button label="Disabled" :variant="'destructive-outline' as never" is-disabled />
            </HStack>
          </VStack>
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Typography Scale -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Typography Scale</Heading>
        <Divider />
        <VStack :gap="3">
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Display 1</Text>
            <Text type="display-1" as="h1">The quick brown fox</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Display 2</Text>
            <Text type="display-2" as="h1">The quick brown fox</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Display 3</Text>
            <Text type="display-3" as="h1">The quick brown fox</Text>
          </VStack>
          <Divider />
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 1</Text>
            <Heading :level="1">The quick brown fox</Heading>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 2</Text>
            <Heading :level="2">The quick brown fox</Heading>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 3</Text>
            <Heading :level="3">The quick brown fox</Heading>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 4</Text>
            <Heading :level="4">The quick brown fox</Heading>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 5</Text>
            <Heading :level="5">The quick brown fox</Heading>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Heading 6</Text>
            <Heading :level="6">The quick brown fox</Heading>
          </VStack>
          <Divider />
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Large</Text>
            <Text type="large">The quick brown fox jumps over the lazy dog</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Body</Text>
            <Text type="body">The quick brown fox jumps over the lazy dog</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Label</Text>
            <Text type="label">The quick brown fox jumps over the lazy dog</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Supporting</Text>
            <Text type="supporting">The quick brown fox jumps over the lazy dog</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Code</Text>
            <Text type="code">const fox = &apos;quick brown&apos;;</Text>
          </VStack>
        </VStack>
      </VStack>
    </Card>
  </div>
</template>
