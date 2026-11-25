<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Button} from '@syntrofic/core/Button';
import {Heading, Text} from '@syntrofic/core/Text';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {TabList, Tab} from '@syntrofic/core/TabList';
import {Icon} from '@syntrofic/core/Icon';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Calendar} from '@syntrofic/core/Calendar';
import Sparkline from './CardExamplesSparkline.vue';

const settingsTab = ref('general');
</script>

<template>
  <!-- Settings Navigation -->
  <div class="card-examples__specimen">
    <Card>
      <HStack :gap="6">
        <VStack :gap="3" style="flex: 1">
          <Text type="label" weight="bold" color="secondary">Overview</Text>
          <HStack v-for="item in [ {name: 'Dashboard', color: 'accent' as const}, {name: 'Transactions', color: 'accent' as const}, {name: 'Investments', color: 'success' as const}, {name: 'Goals', color: 'success' as const}, {name: 'Budget', color: 'warning' as const}, {name: 'Reports', color: 'warning' as const}, {name: 'Documents', color: 'accent' as const}, ]" :key="item.name" :gap="2" v-align="center">
            <StatusDot :variant="item.color" :label="item.name" />
            <Text type="body">{{ item.name }}</Text>
          </HStack>
        </VStack>
        <VStack :gap="3" style="flex: 1">
          <Text type="label" weight="bold" color="secondary">Account</Text>
          <HStack v-for="item in [ {name: 'Profile', color: 'accent' as const}, {name: 'Billing', color: 'accent' as const}, {name: 'Notifications', color: 'success' as const}, {name: 'Security', color: 'warning' as const}, {name: 'Help Center', color: 'success' as const}, {name: 'Contact Us', color: 'accent' as const}, {name: 'Status', color: 'success' as const}, ]" :key="item.name" :gap="2" v-align="center">
            <StatusDot :variant="item.color" :label="item.name" />
            <Text type="body">{{ item.name }}</Text>
          </HStack>
        </VStack>
      </HStack>
    </Card>
  </div>

  <!-- Payments Navigation -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <HStack :gap="2" v-align="center">
          <Text type="supporting" color="secondary">Home</Text>
          <Icon icon="chevronRight" size="xsm" color="secondary" />
          <Text type="supporting" color="secondary">...</Text>
          <Icon icon="chevronRight" size="xsm" color="secondary" />
          <Text type="label">Payments</Text>
        </HStack>
        <Divider />
        <div v-for="(item, i) in [ { title: 'Change transfer limit', desc: 'Adjust how much you can send from your balance.', }, { title: 'Scheduled transfers', desc: 'Set up a transfer to send at a later date.', }, { title: 'Direct Debits', desc: 'Set up and manage regular payments.', }, { title: 'Recurring card payments', desc: 'Manage your repeated card transactions.', }, ]" :key="i" class="card-examples__row">
          <VStack :gap="1">
            <Text type="body" weight="bold">{{ item.title }}</Text>
            <Text type="supporting" color="secondary">{{ item.desc }}</Text>
          </VStack>
          <Icon icon="chevronRight" size="sm" color="secondary" />
        </div>
      </VStack>
    </Card>
  </div>

  <!-- FAQ / Settings Tabs -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <TabList v-model:value="settingsTab">
          <Tab value="general" label="General" />
          <Tab value="billing" label="Billing" />
          <Tab value="goals" label="Goals" />
        </TabList>
        <Divider />
        <VStack :gap="3">
          <Text type="label" weight="bold">How do I set up a custom financial goal?</Text>
          <Text type="body" color="secondary">
            Click New Goal from the Savings Targets card. Choose a category, set a target amount and date, and we&apos;ll calculate the monthly contribution needed.
          </Text>
          <Divider />
          <Text type="label" weight="bold">Can I track multiple goals at once?</Text>
          <Divider />
          <Text type="label" weight="bold">How are monthly contributions calculated?</Text>
          <Divider />
          <Button label="Contact Support" variant="secondary" class="card-examples__full-width" />
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Upcoming Payments -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Upcoming Payments</Heading>
        <Text type="supporting" color="secondary">Select a date to view scheduled payments.</Text>
        <Calendar />
        <Divider />
        <div v-for="(p, i) in [ { name: 'Netflix Subscription', date: 'Apr 15, 2024', amt: '$19.99', }, {name: 'Rent Payment', date: 'Apr 1, 2024', amt: '$2,400.00'}, {name: 'Auto Insurance', date: 'Apr 22, 2024', amt: '$186.00'}, ]" :key="i" class="card-examples__row">
          <VStack :gap="0">
            <Text type="body" weight="bold">{{ p.name }}</Text>
            <Text type="supporting" color="secondary">{{ p.date }}</Text>
          </VStack>
          <Text type="body" weight="bold">{{ p.amt }}</Text>
        </div>
      </VStack>
    </Card>
  </div>

  <!-- QR Code / Mobile Connect -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__placeholder">
          <Text type="body" color="secondary">QR Code</Text>
        </div>
        <Heading :level="3">Scan to connect your mobile device</Heading>
        <Text type="supporting" color="secondary">
          Open the Ledger mobile app and scan this code to link your device.
        </Text>
        <Button label="Got it" variant="secondary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Q2 Dividend Income -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__row">
          <Heading :level="3">Q2 Dividend Income</Heading>
          <Button label="Close" variant="ghost" size="sm" is-icon-only>
            <template #icon>
              <Icon icon="close" size="sm" />
            </template>
          </Button>
        </div>
        <Text type="supporting" color="secondary">Quarterly dividend payouts across your portfolio holdings.</Text>
        <Divider />
        <div v-for="(d, i) in [ {name: 'Vanguard VIG', shares: '450 Shares', amt: '$1,842.10'}, {name: 'S&amp;P 500 VOO', shares: '112 Shares', amt: '$928.40'}, {name: 'Apple AAPL', shares: '85 Shares', amt: '$340.00'}, {name: 'Realty Income', shares: '320 Shares', amt: '$1,139.50'}, ]" :key="i" class="card-examples__row">
          <VStack :gap="0">
            <Text type="body" weight="bold">{{ d.name }}</Text>
            <Text type="supporting" color="secondary">{{ d.shares }}</Text>
          </VStack>
          <HStack :gap="2" v-align="center">
            <Sparkline :values="[8, 12, 6, 15, 10, 18]" />
            <Text type="body" weight="bold">{{ d.amt }}</Text>
          </HStack>
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Savings Target Progress -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="2">$24,000</Heading>
        <Text type="supporting" color="secondary">80% of $30,000</Text>
        <ProgressBar label="Savings Progress" :value="80" />
        <Divider />
        <div class="card-examples__row">
          <Text type="body">Projected Finish</Text>
          <Text type="body" weight="bold">October 2024</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Monthly Average</Text>
          <Text type="body" weight="bold">$1,250</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Top Contributor</Text>
          <Text type="body" weight="bold">Auto-Transfer</Text>
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Dollar-Cost Averaging -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Dollar-Cost Averaging</Heading>
        <Text type="supporting" color="secondary">A strategy for building wealth over time.</Text>
        <Text type="body" color="secondary">
          Over time, this smooths out the average cost of your investments. When prices drop, your fixed amount buys more shares. When prices rise, you buy fewer. The result is a lower average cost per share compared to lump-sum investing during volatile periods.
        </Text>
      </VStack>
    </Card>
  </div>

  <!-- Cover Art / Upload -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Text type="supporting" color="secondary">COVER ART</Text>
        <img src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&amp;h=400&amp;fit=crop" alt="Cover art" class="card-examples__cover" />
        <Heading :level="3">Upload Artwork</Heading>
        <Text type="supporting" color="secondary">Minimum 3000 × 3000px — JPEG or PNG only</Text>
      </VStack>
    </Card>
  </div>
</template>
