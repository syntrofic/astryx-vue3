<script setup lang="ts">
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList, TabMenu} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {useToast} from '@syntrofic/core/Toast';
import {money} from '../shared/checkoutData';
import {useMediaQuery} from '../shared/composables';
import {ACTIVITY, DISCOUNT, PRODUCTS, SHIPPING, SUBTOTAL, TAX, TOTAL} from './data';
import OrderDetailsPanel from './OrderDetailsPanel.vue';

const activeTab = ref('details');
const panel = ref(true);
const narrow = useMediaQuery('(max-width: 1024px)', true);
const refund = ref(false);
const toast = useToast();
const invoice = [
  {label: 'Subtotal', description: `${PRODUCTS.length} items`, price: money(SUBTOTAL)},
  {label: 'Discount', description: 'New customer code: NEW15', price: `− ${money(DISCOUNT)}`},
  {label: 'Shipping', description: 'Free shipping (0.0lbs) USPS', price: money(SHIPPING)},
  {label: 'Tax', description: 'Sales tax (8.25%)', price: money(TAX)},
  {label: 'Total', description: '', price: money(TOTAL)},
];
function demo(text: string, id: string): void {
  toast({body: `Demo: ${text}`, uniqueID: id});
}
</script>

<template>
  <Layout height="fill" :content-width="1000" default-has-dividers>
    <template #header>
      <LayoutHeader has-divider :padding="4" :padding-block-end="0">
        <VStack :gap="3">
          <HStack :gap="4" v-align="start" wrap="wrap">
            <StackItem size="fill">
              <Link href="#" color="secondary" @click.prevent>← All orders</Link>
              <Heading :level="1" :max-lines="1">#1001</Heading>
              <HStack :gap="2" v-align="center" wrap="wrap">
                <Text type="body">{{ PRODUCTS.length }} ordered items</Text>
                <Text type="supporting" color="secondary">・</Text>
                <Avatar name="Jane Doe" size="sm" /><Text type="body">Jane Doe</Text>
                <Text type="supporting" color="secondary">・</Text>
                <Badge variant="warning" label="Unfulfilled" />
                <Text type="supporting" color="secondary">・</Text>
                <Icon icon="calendar" size="sm" color="secondary" /><Text type="body">02/23/2026</Text>
                <Text type="supporting" color="secondary">・</Text>
                <Text type="body">Needs attention</Text>
                <Link href="#" color="secondary" @click.prevent>See all</Link>
              </HStack>
            </StackItem>
            <HStack :gap="2" :class="{'order-detail__actions--narrow': narrow}">
              <Button label="Restock" variant="secondary" :width="narrow ? '100%' : undefined"
                @click="demo('a restock would be requested for order #1001 here', 'restock')" />
              <Button label="Edit" variant="secondary" :width="narrow ? '100%' : undefined"
                @click="demo('the order editor would open here', 'edit')" />
            </HStack>
          </HStack>
          <HStack v-align="center">
            <StackItem size="fill">
              <TabList v-model:value="activeTab" size="lg" is-full-bleed>
                <Tab value="details" label="Details" /><Tab value="invoices" label="Invoices" />
                <Tab value="timeline" label="Timeline" />
                <TabMenu label="More" :options="[{value: 'customer', label: 'Customer'}, {value: 'analysis', label: 'Analysis'}]" />
              </TabList>
            </StackItem>
            <Button v-if="!narrow" :label="panel ? 'Hide panel' : 'Show panel'" variant="ghost"
              is-icon-only @click="panel = !panel">
              <template #icon><Icon icon="info" size="sm" /></template>
            </Button>
          </HStack>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent>
        <VStack :gap="4">
          <Section>
            <VStack :gap="4">
              <HStack v-align="center" h-align="between" :gap="2" wrap="wrap">
                <HStack :gap="2" v-align="center"><Heading :level="2">Items</Heading><Badge variant="warning" label="Unfulfilled" /></HStack>
                <HStack :gap="2">
                  <Button label="Fulfill item" variant="ghost" @click="demo(`fulfillment would start for ${PRODUCTS.length} items here`, 'fulfill')" />
                  <Button label="Create label" variant="secondary" @click="demo('a shipping label would be created for order #1001 here', 'label')" />
                </HStack>
              </HStack>
              <List density="spacious" class="order-detail__list">
                <ListItem v-for="product in PRODUCTS" :key="product.name" :label="product.name"
                  @click="demo(`${product.name} would open here`, product.name)">
                  <template #start><Thumbnail :src="product.image" :alt="product.name" /></template>
                  <template #description>
                    <VStack :gap="0"><Text v-for="line in product.details.split('\n')" :key="line" type="supporting" color="secondary">{{ line }}</Text></VStack>
                  </template>
                  <template #end>
                    <VStack :gap="0" h-align="end">
                      <Text type="body" weight="bold">{{ money(product.price * product.qty) }}</Text>
                      <Text type="supporting" color="secondary">{{ money(product.price) }} × {{ product.qty }}</Text>
                    </VStack>
                  </template>
                </ListItem>
              </List>
            </VStack>
          </Section>
          <Section>
            <VStack :gap="4">
              <HStack v-align="center" h-align="between" :gap="2" wrap="wrap">
                <HStack :gap="2" v-align="center"><Heading :level="2">Invoice</Heading><Badge variant="success" label="Paid" /></HStack>
                <HStack :gap="2">
                  <Button label="Refund" variant="ghost" @click="refund = true" />
                  <Button label="Send Invoice" variant="secondary" @click="demo('the invoice would be sent to janedoe@email.com here', 'invoice')" />
                </HStack>
              </HStack>
              <MetadataList>
                <MetadataListItem v-for="line in invoice" :key="line.label" :label="line.label">
                  <HStack h-align="between"><Text type="body">{{ line.description }}</Text><Text type="body" :weight="line.label === 'Total' ? 'bold' : 'normal'">{{ line.price }}</Text></HStack>
                </MetadataListItem>
              </MetadataList>
              <Divider />
              <MetadataList><MetadataListItem label="Paid by customer">
                <HStack h-align="between"><Text type="body">Visa ...7482</Text><Text type="body">{{ money(TOTAL) }}</Text></HStack>
              </MetadataListItem></MetadataList>
            </VStack>
          </Section>
          <Section>
            <VStack :gap="4">
              <HStack v-align="center" h-align="between">
                <Heading :level="2">Timeline</Heading>
                <Button label="Filters" variant="ghost" is-icon-only @click="demo('timeline filters would open here', 'timeline-filters')">
                  <template #icon><Icon icon="search" size="sm" /></template>
                </Button>
              </HStack>
              <HStack v-for="item in ACTIVITY" :key="item.time" :gap="3" v-align="start">
                <Avatar :name="item.user" size="md" />
                <StackItem size="fill">
                  <VStack :gap="2">
                    <Card variant="muted" :padding="3">
                      <VStack :gap="1">
                        <Text type="body" weight="bold">{{ item.user }}</Text>
                        <Text type="body">{{ item.text }}</Text>
                        <Text v-for="change in ('changes' in item ? item.changes : [])" :key="change" type="supporting" color="secondary">{{ change }}</Text>
                      </VStack>
                    </Card>
                    <Text type="supporting" color="secondary">{{ 'reactions' in item ? item.reactions : '' }} ・ Like ・ Reply ・ {{ item.time }}</Text>
                  </VStack>
                </StackItem>
              </HStack>
            </VStack>
          </Section>
          <VStack v-if="narrow" :gap="4">
            <Heading :level="2">Order details</Heading>
            <OrderDetailsPanel :section-level="3" />
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
    <template v-if="!narrow && panel" #end>
      <LayoutPanel :width="320" :padding="4" role="complementary"><OrderDetailsPanel /></LayoutPanel>
    </template>
  </Layout>
  <AlertDialog :is-open="refund" title="Refund this order?" description="This is a local refund demonstration."
    action-label="Refund" :on-open-change="open => refund = open" :on-action="() => { refund = false; demo('the refund would be issued here', 'refund'); }" />
</template>

<style scoped>
.order-detail__actions--narrow { flex-basis: 100%; }
.order-detail__list { margin-inline: -8px; }
</style>
