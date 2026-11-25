<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Button} from '@syntrofic/core/Button';
import {Heading, Text} from '@syntrofic/core/Text';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {TextInput} from '@syntrofic/core/TextInput';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Icon} from '@syntrofic/core/Icon';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';

const email = ref('artist@studio.inc');
const notes = ref('');
const ticker = ref('VOO');
const preferredCurrency = ref('USD — United States Dollar');
const orderType = ref('Market Order');
</script>

<template>
  <!-- Contribution History -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__row">
          <Heading :level="3">Contribution History</Heading>
          <Badge label="+12% vs last month" variant="info" />
        </div>
        <Text type="supporting" color="secondary">Last 6 months of activity</Text>
        <div class="card-examples__chart">
          <div v-for="(h, i) in [40, 55, 60, 70, 55, 65]" :key="i" class="card-examples__bar-purple" :style="{height: `${h}px`}" />
        </div>
        <HStack :gap="4">
          <Text v-for="m in ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May']" :key="m" type="supporting" color="secondary">
            {{ m }}
          </Text>
        </HStack>
        <Divider />
        <div class="card-examples__row">
          <div class="card-examples__section-container">
            <VStack :gap="1">
              <Text type="supporting" color="secondary">UPCOMING</Text>
              <Text type="label">May 25, 2024</Text>
              <Text type="supporting" color="secondary">$1,000 scheduled</Text>
            </VStack>
          </div>
          <div class="card-examples__section-container">
            <VStack :gap="1">
              <Text type="supporting" color="secondary">AUTO-SAVE PLAN</Text>
              <Text type="label">Accelerated</Text>
              <Text type="supporting" color="secondary">Recurring weekly</Text>
            </VStack>
          </div>
        </div>
        <Button label="View Full Report" variant="primary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Payout Threshold -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Payout Threshold</Heading>
          <Button label="Close" variant="ghost" size="sm" is-icon-only>
            <template #icon>
              <Icon icon="close" size="sm" />
            </template>
          </Button>
        </div>
        <Text type="supporting" color="secondary">
          Set the minimum balance required before a payout is triggered.
        </Text>
        <Selector label="Preferred Currency" :options="[ 'USD — United States Dollar', 'EUR — Euro', 'GBP — British Pound', ].map(value => ({value, label: value}))" :value="preferredCurrency" @update:value="value => { if (value !== null) preferredCurrency = value; }" />
        <VStack :gap="2">
          <div class="card-examples__row">
            <Text type="label">Minimum Payout Amount</Text>
            <Heading :level="2">$2500.00</Heading>
          </div>
          <Slider label="Payout amount" is-label-hidden :default-value="50" />
          <div class="card-examples__row">
            <Text type="supporting" color="secondary">$50 (MIN)</Text>
            <Text type="supporting" color="secondary">$10,000 (MAX)</Text>
          </div>
        </VStack>
        <TextInput label="Notes" placeholder="Add any notes for this payout configuration..." v-model:value="notes" />
        <Button label="Save Threshold" variant="primary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Savings Targets -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Savings Targets</Heading>
          <Button label="New Goal" variant="primary" size="sm" />
        </div>
        <Text type="supporting" color="secondary">Active milestones for 2024</Text>
        <VStack :gap="1">
          <Text type="supporting" color="secondary">RETIREMENT</Text>
          <Heading :level="2">$420,000</Heading>
          <ProgressBar label="Retirement" :value="65" />
          <div class="card-examples__row">
            <Text type="supporting" color="secondary">65% achieved</Text>
            <Text type="supporting" color="secondary">$273,000</Text>
          </div>
        </VStack>
        <VStack :gap="1">
          <Text type="supporting" color="secondary">REAL ESTATE</Text>
          <Heading :level="2">$85,000</Heading>
          <ProgressBar label="Real Estate" :value="32" />
          <div class="card-examples__row">
            <Text type="supporting" color="secondary">32% achieved</Text>
            <Text type="supporting" color="secondary">$27,200</Text>
          </div>
        </VStack>
        <Text type="supporting" color="secondary">You have not met your targets for this year.</Text>
      </VStack>
    </Card>
  </div>

  <!-- Buy Investment -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Buy Investment</Heading>
        <TextInput label="Amount to Invest" default-value="1,000.00" />
        <Selector label="Order Type" :options="['Market Order', 'Limit Order', 'Stop Order'].map(value => ({value, label: value}))" :value="orderType" @update:value="value => { if (value !== null) orderType = value; }" />
        <Text type="supporting" color="secondary">Market orders execute at the current price.</Text>
        <Divider />
        <div class="card-examples__row">
          <Text type="body">Estimated Shares</Text>
          <Text type="body" weight="bold">1.95</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Buying Power</Text>
          <Text type="body" weight="bold">$12,450.00</Text>
        </div>
        <Button label="Review Order" variant="primary" class="card-examples__full-width" />
        <Text type="supporting" color="secondary">
          Trades are typically executed within minutes during market hours.
        </Text>
      </VStack>
    </Card>
  </div>

  <!-- Account Access -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Account Access</Heading>
        <Text type="supporting" color="secondary">Update your credentials or re-authenticate.</Text>
        <TextInput label="Email Address" v-model:value="email" />
        <TextInput label="Current Password" type="password" default-value="password123" />
        <Button label="Update Security" variant="primary" class="card-examples__full-width" />
        <VStack :gap="2">
          <HStack :gap="2" v-align="center">
            <StatusDot variant="warning" label="Warning" />
            <Text type="supporting">Danger Zone</Text>
          </HStack>
          <Text type="supporting" color="secondary">Archive account and remove catalog</Text>
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Payout Preferences -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Payout Preferences</Heading>
          <Button label="Close" variant="ghost" size="sm" is-icon-only>
            <template #icon>
              <Icon icon="close" size="sm" />
            </template>
          </Button>
        </div>
        <Text type="supporting" color="secondary">Receiving Method</Text>
        <TextInput label="Account Holder Name" default-value="Synthetic Horizons Music LLC" />
        <RadioList label="Receiving Method" default-value="bank">
          <RadioListItem value="bank" label="Bank Transfer — SWIFT / IBAN" />
          <RadioListItem value="paypal" label="PayPal — Instant Payout" />
        </RadioList>
        <TextInput label="IBAN / Account Number" default-value="DE89 3704 0044 ..." />
        <Button label="Save Payout Settings" variant="primary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Stock Performance -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Stock Performance</Heading>
        <Text type="supporting" color="secondary">6-month price history.</Text>
        <Selector label="Ticker" :options="['VOO', 'AAPL', 'GOOGL', 'MSFT'].map(value => ({value, label: value}))" :value="ticker" @update:value="value => { if (value !== null) ticker = value; }" />
        <div class="card-examples__chart">
          <div v-for="(h, i) in [30, 45, 38, 52, 48, 55, 42, 60, 58, 65, 50, 70]" :key="i" class="card-examples__bar" :style="{height: `${h}px`}" />
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Distribute Track -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Distribute Track</Heading>
        <Text type="supporting" color="secondary">
          Upload your first master and start reaching listeners on Spotify, Apple Music and more.
        </Text>
        <HStack :gap="2">
          <Button label="Create Release" variant="primary" size="sm" />
          <Button label="+" variant="secondary" size="sm" />
        </HStack>
      </VStack>
    </Card>
  </div>

  <!-- Clearinghouse Balance -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Text type="supporting" color="secondary">Clearhouse Balance</Text>
        <Heading :level="1">$0.00</Heading>
        <HStack :gap="2" v-align="center">
          <div class="card-examples__dot" />
          <Text type="supporting" color="secondary">Pending Setup</Text>
        </HStack>
        <Divider />
        <div class="card-examples__row">
          <Text type="body">Net Royalties</Text>
          <Text type="body" weight="bold">$0.00</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Processing Fee</Text>
          <Text type="body" weight="bold">-$0.00</Text>
        </div>
        <Divider />
        <div class="card-examples__row">
          <Text type="body">Total Ready to Claim</Text>
          <Text type="body" weight="bold">$0.00 USD</Text>
        </div>
        <Text type="supporting" color="secondary">
          Once your bank is connected, balances over $10.00 are automatically eligible for monthly distribution on the 15th of each month.
        </Text>
      </VStack>
    </Card>
  </div>
</template>
