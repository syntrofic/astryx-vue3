<script setup lang="ts">
import {computed, h, reactive, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Section} from '@syntrofic/core/Section';
import {Selector, type SelectorOptionData} from '@syntrofic/core/Selector';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import {createStaticSource, type SearchableItem} from '@syntrofic/core/Typeahead';
import {useMediaQuery} from '../shared/composables';
import {shellIcon} from '../shared/shellIcons';
import {
  ACTIVITY, ASSIGNEE_OPTIONS, ATTACHMENTS, HEADER_ACTIONS, LABEL_OPTIONS, PRIORITY_OPTIONS,
  STATUS_OPTIONS, SUBTASKS, type WorkItemFields,
} from './data';
import WorkItemDetailsPanel from './WorkItemDetailsPanel.vue';

const fields = reactive<WorkItemFields>({status: 'in_progress', assignee: 'priya-shah', priority: 'high', labels: [...LABEL_OPTIONS]});
const statuses = STATUS_OPTIONS.map(({value, label, status}) => ({value, label, icon: h(StatusDot, {variant: status, label})}));
const assignees = ASSIGNEE_OPTIONS.map(({value, label}) => ({value, label, icon: h(Avatar, {name: label, size: 'sm'})}));
const priorities = [...PRIORITY_OPTIONS];
const labelSource = createStaticSource(LABEL_OPTIONS);
const tasks = reactive(SUBTASKS.map(task => ({...task})));
const doneCount = computed(() => tasks.filter(task => task.isDone).length);
const narrow = useMediaQuery('(max-width: 1024px)', true);
const phone = useMediaQuery('(max-width: 600px)', true);
const detailsOpen = ref(true);
const comment = ref('');
const commentField = ref<HTMLElement>();
const attachmentToDelete = ref<(typeof ATTACHMENTS)[number]>();
const toast = useToast();

function renderPriority(option: SelectorOptionData) {
  const priority = priorities.find(item => item.value === option.value);
  return h(Badge, {label: option.label ?? option.value, variant: priority?.badge ?? 'neutral'});
}

function renderLabel(item: SearchableItem, onRemove: () => void) {
  const color = LABEL_OPTIONS.find(label => label.id === item.id)?.color;
  return h(Token, {label: item.label, color, onRemove});
}

function updateLabels(items: SearchableItem[]) {
  fields.labels = items.flatMap(item => {
    const label = LABEL_OPTIONS.find(option => option.id === item.id);
    return label ? [label] : [];
  });
}

function demo(body: string, id: string) {
  toast({body: `Demo: ${body}`, uniqueID: id});
}

function attachmentActions(attachment: (typeof ATTACHMENTS)[number]) {
  return [
    {label: 'Edit', icon: shellIcon('EditIcon'), onClick: () => demo(`${attachment.title} would open for editing here`, `edit-${attachment.id}`)},
    {label: 'Delete', icon: shellIcon('DeleteIcon'), onClick: () => { attachmentToDelete.value = attachment; }},
  ];
}

function deleteAttachment() {
  const attachment = attachmentToDelete.value;
  if (!attachment) return;
  attachmentToDelete.value = undefined;
  demo(`${attachment.title} would be deleted here`, `delete-${attachment.id}`);
}

function focusComment() {
  const field = commentField.value?.querySelector('textarea');
  field?.scrollIntoView({behavior: 'smooth', block: 'center'});
  field?.focus({preventScroll: true});
}

function submitComment() {
  if (!comment.value.trim()) return;
  demo('the comment would be posted here', 'comment');
  comment.value = '';
}
</script>

<template>
  <Layout height="fill" :content-width="1260">
    <template #header>
      <LayoutHeader :padding="6" has-divider>
        <VStack :gap="4">
          <HStack :gap="4" v-align="start" h-align="between">
            <VStack :gap="2">
              <HStack :gap="4" v-align="center" wrap="wrap">
                <Link href="#" type="supporting" color="secondary" @click.prevent>← All Tasks</Link>
                <Divider orientation="vertical" class="work-detail__breadcrumb-rule" />
                <Text type="supporting" color="secondary">PLT-247</Text>
                <Divider orientation="vertical" class="work-detail__breadcrumb-rule" />
                <Text type="supporting" color="secondary">Platform / Onboarding</Text>
              </HStack>
              <Heading :level="1" :max-lines="2">Refresh onboarding flow for workspaces</Heading>
            </VStack>
            <HStack v-if="!narrow" :gap="1">
              <Button v-for="action in HEADER_ACTIONS" :key="action.label" :label="action.label" variant="secondary" is-icon-only
                @click="demo(`${action.label} would happen here`, `header-${action.label}`)">
                <template #icon><Icon :icon="shellIcon(action.icon)" size="sm" /></template>
              </Button>
              <Button :label="detailsOpen ? 'Hide details' : 'Show details'" variant="secondary" @click="detailsOpen = !detailsOpen" />
            </HStack>
          </HStack>
          <HStack :gap="1" v-align="center" wrap="wrap">
            <Selector v-model:value="fields.status" label="Status" is-label-hidden :options="statuses" />
            <Selector v-model:value="fields.priority" label="Priority" is-label-hidden :options="priorities"
              :render-value="renderPriority" :render-option="renderPriority" />
            <Selector v-model:value="fields.assignee" label="Assignee" is-label-hidden has-search search-placeholder="Search assignees..." :options="assignees" />
            <Tokenizer :value="fields.labels" @update:value="updateLabels" label="Labels" is-label-hidden :search-source="labelSource" :render-token="renderLabel" />
          </HStack>
        </VStack>
      </LayoutHeader>
    </template>

    <template #content>
      <LayoutContent :padding="6" role="main">
        <VStack :gap="6">
          <Section :padding="6">
            <VStack :gap="4">
              <Heading :level="2">Description</Heading>
              <VStack :gap="2">
                <Text type="body">Reduce the drop-off between account creation and first meaningful action in a new workspace. Recent cohorts activate at 42 percent by day seven, and interview evidence points to an empty starting state and a long welcome sequence as the two largest contributors.</Text>
                <Text type="body">Ship a revised flow that shortens the sequence, seeds every new workspace with a sample project, and measures activation as the percentage of workspaces that reach three completed actions in the first three days.</Text>
              </VStack>
              <VStack :gap="2">
                <Heading :level="4" :accessibility-level="3">Success criteria</Heading>
                <ul class="work-detail__criteria">
                  <li><Text type="body">Day-seven activation rises from 42 to 55 percent for new workspaces in the variant.</Text></li>
                  <li><Text type="body">Median time to first completed action drops below eight minutes.</Text></li>
                  <li><Text type="body">No regression in day-thirty retention.</Text></li>
                </ul>
              </VStack>
            </VStack>
          </Section>

          <Divider />
          <Section :padding="6">
            <VStack :gap="4">
              <HStack :gap="2" v-align="center" h-align="between" wrap="wrap">
                <Heading :level="2">Subtasks</Heading>
                <Button label="Add subtask" @click="demo('a new subtask would be added here', 'add-subtask')" />
              </HStack>
              <HStack :gap="3" v-align="center">
                <Text type="supporting" color="secondary">{{ doneCount }} of {{ tasks.length }} complete</Text>
                <StackItem size="fill"><ProgressBar label="Subtask progress" is-label-hidden :value="doneCount / tasks.length * 100" variant="success" /></StackItem>
              </HStack>
              <VStack :gap="2" role="list">
                <HStack v-for="task in tasks" :key="task.id" :gap="2" :v-align="phone ? 'start' : 'center'" :wrap="phone ? 'wrap' : undefined"
                  role="listitem" class="work-detail__task">
                  <StackItem size="fill">
                    <CheckboxInput :value="task.isDone" :label="task.title" @update:value="task.isDone = $event === true" />
                  </StackItem>
                  <HStack :gap="2" v-align="center">
                    <Timestamp :value="task.due" format="date" type="supporting" color="secondary" />
                    <Avatar :name="task.assignee" size="sm" />
                  </HStack>
                </HStack>
              </VStack>
            </VStack>
          </Section>

          <Divider />
          <Section :padding="6">
            <VStack :gap="4">
              <HStack :gap="2" v-align="center" h-align="between" wrap="wrap">
                <Heading :level="2">Attachments</Heading>
                <Button label="Add attachment" @click="demo('a file picker would open here', 'add-attachment')" />
              </HStack>
              <VStack :gap="1">
                <ClickableCard v-for="attachment in ATTACHMENTS" :key="attachment.id" :label="`Open ${attachment.title}`" :href="attachment.href" :padding="3" @click.prevent>
                  <HStack :gap="4" v-align="center">
                    <span class="work-detail__attachment-icon">
                      <Icon :icon="shellIcon(attachment.kind === 'link' ? 'LinkIcon' : 'DocumentIcon')" size="lg" color="secondary" />
                    </span>
                    <StackItem size="fill">
                      <VStack :gap="0">
                        <Text type="body" weight="semibold">{{ attachment.title }}</Text>
                        <Text type="supporting" color="secondary">{{ attachment.subtitle }}</Text>
                      </VStack>
                    </StackItem>
                    <MoreMenu presentation="adaptive" :label="`Actions for ${attachment.title}`" :items="attachmentActions(attachment)" />
                  </HStack>
                </ClickableCard>
              </VStack>
            </VStack>
          </Section>

          <Divider />
          <Section :padding="6">
            <VStack :gap="10">
              <HStack :gap="2" v-align="center" h-align="between" wrap="wrap">
                <Heading :level="2">Comments and activity</Heading>
                <Button label="Add comment" @click="focusComment" />
              </HStack>
              <VStack :gap="6">
                <HStack v-for="entry in ACTIVITY" :key="entry.id" :gap="3" v-align="start">
                  <Avatar :name="entry.author" size="sm" />
                  <StackItem size="fill">
                    <VStack :gap="1">
                      <HStack :gap="2" v-align="center" wrap="wrap">
                        <Text type="body" weight="semibold">{{ entry.author }}</Text>
                        <Text v-if="entry.kind === 'event'" type="supporting" color="secondary">{{ entry.body }}</Text>
                        <StackItem size="fill" />
                        <Timestamp :value="entry.time" format="relative" type="supporting" color="secondary" />
                      </HStack>
                      <template v-if="entry.kind === 'comment'">
                        <Card variant="muted" :padding="3"><Text type="body">{{ entry.body }}</Text></Card>
                        <Link href="#" color="secondary" @click.prevent>Reply</Link>
                      </template>
                    </VStack>
                  </StackItem>
                </HStack>
              </VStack>
              <VStack :gap="2" h-align="stretch">
                <div ref="commentField"><TextArea v-model:value="comment" width="100%" label="Add a comment" is-label-hidden placeholder="Write a comment…" :rows="5" /></div>
                <HStack :gap="2" h-align="end">
                  <Button label="Cancel" variant="ghost" @click="comment = ''" />
                  <Button label="Comment" variant="primary" :is-disabled="!comment.trim()" @click="submitComment" />
                </HStack>
              </VStack>
            </VStack>
          </Section>

          <template v-if="narrow">
            <Divider />
            <Heading :level="2">Task details</Heading>
            <WorkItemDetailsPanel :fields="fields" />
          </template>
        </VStack>
      </LayoutContent>
    </template>

    <template v-if="!narrow && detailsOpen" #end>
      <LayoutPanel :width="340" :padding="6" role="complementary" has-divider><WorkItemDetailsPanel :fields="fields" /></LayoutPanel>
    </template>
  </Layout>

  <AlertDialog :is-open="attachmentToDelete !== undefined" :title="`Delete ${attachmentToDelete?.title ?? 'attachment'}?`"
    description="This demo won't delete anything." action-label="Delete"
    :on-open-change="open => { if (!open) attachmentToDelete = undefined; }" :on-action="deleteAttachment" />
</template>

<style scoped>
.work-detail__breadcrumb-rule { align-self: center; block-size: 12px; }
.work-detail__criteria { margin: 0; padding-inline-start: var(--spacing-6); }
.work-detail__task { min-inline-size: 0; }
.work-detail__attachment-icon {
  display: grid;
  place-items: center;
  inline-size: var(--spacing-10);
  block-size: var(--spacing-10);
  background: var(--color-background-muted);
  border-radius: var(--radius-element);
}
</style>
