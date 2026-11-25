<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {Button} from '@syntrofic/core/Button';
import {Heading, Text} from '@syntrofic/core/Text';
import {Card} from '@syntrofic/core/Card';
import {Avatar} from '@syntrofic/core/Avatar';
import {Divider} from '@syntrofic/core/Divider';
import {TextInput} from '@syntrofic/core/TextInput';
import {Switch} from '@syntrofic/core/Switch';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Icon} from '@syntrofic/core/Icon';
import {Link} from '@syntrofic/core/Link';
import {Selector} from '@syntrofic/core/Selector';

const publicStats = ref(true);
const emailNotifs = ref(true);
const transferAmount = ref('1,200.00');
const goalName = ref('');
const targetAmount = ref('$15,000');
const targetDate = ref('Dec 2025');
const fromAccount = ref('checking');
const toAccount = ref('savings');
const defaultCurrency = ref('USD — United States Dollar');
</script>

<template>
  <!-- Recent Transactions -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__row">
          <VStack :gap="1">
            <Heading :level="3">Recent Transactions</Heading>
            <Text type="supporting" color="secondary">Your latest account activity.</Text>
          </VStack>
          <Link href="#/sandbox/pages/example-cards" :on-click="event => event.preventDefault()">View All</Link>
        </div>
        <Divider />
        <div v-for="(txn, i) in [ { name: 'Blue Bottle Coffee', cat: 'Food &amp; Drink', date: 'Today, 10:24 AM', amt: '-$6.50', initials: 'BB', }, { name: 'Whole Foods Market', cat: 'Groceries', date: 'Yesterday', amt: '-$142.30', initials: 'WF', }, { name: 'Stripe Payout', cat: 'Income', date: 'Oct 12', amt: '+$4,200.00', initials: 'SP', }, { name: 'Uber Technologies', cat: 'Transport', date: 'Oct 11', amt: '-$24.10', initials: 'UT', }, { name: 'Netflix Subscription', cat: 'Entertainment', date: 'Oct 10', amt: '-$19.99', initials: 'NS', }, ]" :key="i">
          <div class="card-examples__row">
            <HStack :gap="3" v-align="center">
              <Avatar :name="txn.initials" size="md" />
              <VStack :gap="0">
                <Text type="body" weight="bold">{{ txn.name }}</Text>
                <Text type="supporting" color="secondary">{{ txn.cat }}</Text>
              </VStack>
            </HStack>
            <VStack :gap="0" style="align-items: flex-end">
              <Text type="body" weight="bold">{{ txn.amt }}</Text>
              <Text type="supporting" color="secondary">{{ txn.date }}</Text>
            </VStack>
          </div>
          <Divider v-if="i < 4" />
        </div>
      </VStack>
    </Card>
  </div>

  <!-- Card Balance -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <div class="card-examples__row">
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Card Balance</Text>
            <Heading :level="3">US$12.94</Heading>
            <Text type="supporting" color="secondary">US$ 1,337.06 Available</Text>
          </VStack>
          <VStack :gap="0" style="align-items: flex-end">
            <Text type="supporting" color="secondary">Payment Due</Text>
            <Heading :level="3">1 Apr</Heading>
            <Link href="#/sandbox/pages/example-cards" :on-click="event => event.preventDefault()">Pay Early</Link>
          </VStack>
        </div>
        <Text type="supporting" color="secondary">Yearly Activity</Text>
        <HStack :gap="2" v-align="center">
          <Text type="supporting" color="secondary">+US$0.25 Daily Cash</Text>
        </HStack>
        <div class="card-examples__chart">
          <div v-for="(h, i) in [20, 35, 15, 45, 30, 50, 25, 40, 55, 35, 45, 30]" :key="i" class="card-examples__bar" :style="{height: `${h}px`}" />
        </div>
        <HStack :gap="2">
          <Text v-for="(m, i) in [ 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D', ]" :key="i" type="supporting" color="secondary">
            {{ m }}
          </Text>
        </HStack>
      </VStack>
    </Card>
  </div>

  <!-- Power Usage -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Power Usage</Heading>
        <Text type="supporting" color="secondary">Whole Home</Text>
        <div class="card-examples__chart">
          <div v-for="(h, i) in [60, 45, 70, 55, 40, 65, 50, 35, 55, 45, 60, 50]" :key="i" class="card-examples__bar" :style="{height: `${h}px`}" />
        </div>
        <Divider />
        <div class="card-examples__row">
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Currently Using</Text>
            <Text type="label" weight="bold">3.4 kW</Text>
          </VStack>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">Solar Gen</Text>
            <Text type="label" weight="bold" color="accent">+1.2 kW</Text>
          </VStack>
        </div>
        <VStack :gap="1">
          <Text type="supporting" color="secondary">Battery Level</Text>
          <ProgressBar label="Battery" :value="85" has-value-label />
        </VStack>
      </VStack>
    </Card>
  </div>

  <!-- Explore Catalog -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Explore Catalog</Heading>
        <Text type="supporting" color="secondary">
          Check your ISRC codes, metadata, and visual assets before going live.
        </Text>
        <Button label="View Catalog" variant="primary" size="sm" />
      </VStack>
    </Card>
  </div>

  <!-- Transfer Funds -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Transfer Funds</Heading>
          <Button label="Close" variant="ghost" size="sm" is-icon-only>
            <template #icon>
              <Icon icon="close" size="sm" />
            </template>
          </Button>
        </div>
        <Text type="supporting" color="secondary">Move money between your connected accounts.</Text>
        <TextInput label="Amount to Transfer" v-model:value="transferAmount" />
        <Selector label="From Account" :options="[ { value: 'checking', label: 'Main Checking (...8401) — $12,450.00', }, { value: 'savings', label: 'High Yield Savings (...1992) — $42,100.00', }, ]" :value="fromAccount" @update:value="value => { if (value !== null) fromAccount = value; }" />
        <Selector label="To Account" :options="[ { value: 'savings', label: 'High Yield Savings (...1992) — $42,100.00', }, { value: 'checking', label: 'Main Checking (...8401) — $12,450.00', }, ]" :value="toAccount" @update:value="value => { if (value !== null) toAccount = value; }" />
        <Divider />
        <div class="card-examples__row">
          <Text type="body">Estimated arrival:</Text>
          <Text type="body" weight="bold">Today, Apr 14</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Transaction fee:</Text>
          <Text type="body" weight="bold">$0.00</Text>
        </div>
        <div class="card-examples__row">
          <Text type="body">Total amount:</Text>
          <Text type="body" weight="bold">$1,200.00</Text>
        </div>
        <Button label="Confirm Transfer" variant="primary" class="card-examples__full-width" />
      </VStack>
    </Card>
  </div>

  <!-- Set a New Milestone -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <Heading :level="3">Set a new milestone</Heading>
        <Text type="supporting" color="secondary">
          Define your financial target and we&apos;ll help you pace your savings.
        </Text>
        <TextInput label="Goal Name" placeholder="e.g. New Car, Home Downpayment" v-model:value="goalName" />
        <HStack :gap="3">
          <TextInput label="Target Amount" v-model:value="targetAmount" />
          <TextInput label="Target Date" v-model:value="targetDate" />
        </HStack>
        <HStack :gap="3">
          <Button label="Create Goal" variant="primary" />
          <Button label="Cancel" variant="ghost" />
        </HStack>
      </VStack>
    </Card>
  </div>

  <!-- Connect Bank -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="3">
        <Heading :level="3">Connect Bank</Heading>
        <Text type="supporting" color="secondary">
          Link your payment method to receive monthly royalty distributions automatically.
        </Text>
        <Button label="Set Up Payouts" variant="primary" size="sm" />
      </VStack>
    </Card>
  </div>

  <!-- Preferences -->
  <div class="card-examples__specimen">
    <Card>
      <VStack :gap="4">
        <div class="card-examples__row">
          <Heading :level="3">Preferences</Heading>
          <Button label="Close" variant="ghost" size="sm" is-icon-only>
            <template #icon>
              <Icon icon="close" size="sm" />
            </template>
          </Button>
        </div>
        <Text type="supporting" color="secondary">Manage your account settings and notifications.</Text>
        <Selector label="Default Currency" :options="[ 'USD — United States Dollar', 'EUR — Euro', 'GBP — British Pound', ].map(value => ({value, label: value}))" :value="defaultCurrency" @update:value="value => { if (value !== null) defaultCurrency = value; }" />
        <Switch label="Public Statistics" v-model:value="publicStats" />
        <Text type="supporting" color="secondary">
          Allow others to see your total stream count and listening activity
        </Text>
        <Switch label="Email Notifications" v-model:value="emailNotifs" />
        <Text type="supporting" color="secondary">Monthly royalty reports and distribution updates</Text>
        <Divider />
        <HStack :gap="3">
          <Button label="Reset" variant="ghost" />
          <Button label="Save Preferences" variant="primary" />
        </HStack>
      </VStack>
    </Card>
  </div>
</template>
