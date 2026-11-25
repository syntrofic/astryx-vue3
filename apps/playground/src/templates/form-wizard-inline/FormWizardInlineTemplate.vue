<script setup lang="ts">
import {computed, reactive, ref, watch} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Selector} from '@syntrofic/core/Selector';
import {Spinner} from '@syntrofic/core/Spinner';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {JOBS, NODE_VERSIONS, REPOS, RUNNERS, STEP_META, TRIGGERS} from './data';

const active = ref(0);
const repoId = ref<string | null>('web');
const triggers = ref(['pr']);
const jobs = ref(['lint', 'unit', 'build']);
const runnerId = ref('small');
const nodeVersion = ref<string | null>('22');
const strictBranches = ref(true);
const toast = useToast();
const repoOptions = REPOS.map(({id, name}) => ({value: id, label: name}));
const nodeVersions = [...NODE_VERSIONS];
const repo = computed(() => REPOS.find(option => option.id === repoId.value) ?? REPOS[0]);
const runner = computed(() => RUNNERS.find(option => option.id === runnerId.value) ?? RUNNERS[0]);
const selectedJobs = computed(() => JOBS.filter(job => jobs.value.includes(job.id)));
const starved = computed(() => selectedJobs.value.find(job => job.memoryGB > runner.value.memoryGB));
const triggerSummary = computed(() => TRIGGERS.filter(trigger => triggers.value.includes(trigger.id))
  .map(trigger => trigger.label.toLowerCase()).join(' and ')
  .replace('pushes to the default branch', `pushes to ${repo.value.branch}`) || 'nothing yet');
const statusField = (message: string) => ({type: 'error' as const, message});
const repositoryError = computed(() => triggers.value.length ? undefined : statusField('Pick at least one event, or nothing would ever start a run.'));
const pipelineError = computed(() => jobs.value.length ? undefined : statusField('Pick at least one job for the pipeline to run.'));

type AutoState = {status: 'idle' | 'passed' | 'failed'; done: number};
const autoSteps = [2, 3, 4];
const initial = (): AutoState => ({status: 'idle', done: 0});
const state = reactive<Record<number, AutoState>>({2: initial(), 3: initial(), 4: initial()});
const checks = computed<Record<number, {id: string; label: string}[]>>(() => ({
  2: [
    {id: 'auth', label: 'Authenticating as the Northwind CI app'},
    {id: 'perms', label: `Confirming write access to ${repo.value.name}`},
    {id: 'hook', label: `Registering a webhook for ${triggerSummary.value}`},
  ],
  3: [
    {id: 'manifest', label: 'Reading package.json'},
    {id: 'pm', label: 'Detecting the package manager'},
    {id: 'runner', label: 'Locating the test runner'},
    {id: 'cache', label: `Hashing ${repo.value.lockfile} for the cache key`},
  ],
  4: [
    {id: 'provision', label: `Provisioning the ${runner.value.label.toLowerCase()} runner`},
    {id: 'install', label: 'Restoring the cache and installing'},
    ...selectedJobs.value.map(job => ({id: job.id, label: `Running ${job.label.toLowerCase()}`})),
  ],
}));
const autoState = computed(() => state[active.value]);
const activeChecks = computed(() => checks.value[active.value] ?? []);
const failed = computed(() => state[4]?.status === 'failed');
watch([active, () => autoState.value?.done, () => autoState.value?.status, activeChecks], (_, __, cleanup) => {
  const current = autoState.value;
  if (!current || current.status !== 'idle') return;
  const steps = activeChecks.value;
  const atEnd = current.done >= steps.length;
  const timer = setTimeout(() => {
    if (atEnd) {
      current.status = 'passed';
      active.value += 1;
    } else if (active.value === 4 && steps[current.done]?.id === starved.value?.id) {
      current.status = 'failed';
    } else {
      current.done += 1;
    }
  }, atEnd ? 560 : 800);
  cleanup(() => clearTimeout(timer));
});

function goTo(index: number): void {
  if (index > active.value || index < 0) return;
  for (const step of autoSteps) if (step >= index) state[step] = initial();
  active.value = index;
}
function proceed(): void {
  if (active.value === 0 && repositoryError.value || active.value === 1 && pipelineError.value) return;
  if (active.value === 5) toast({body: 'Continuous integration is on', uniqueID: 'ci-enabled'});
  active.value += 1;
}
const jobCount = computed(() => `${selectedJobs.value.length} ${selectedJobs.value.length === 1 ? 'job' : 'jobs'}`);
const duration = (seconds: number) => seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
const trialDuration = computed(() => duration(38 + selectedJobs.value.reduce((total, job) => total + job.seconds, 0)));
const summaries = computed(() => [
  `${repo.value.name} · ${triggerSummary.value}`,
  `${jobCount.value} · ${runner.value.label.toLowerCase()} runner, ${runner.value.memoryGB} GB · Node ${nodeVersion.value}`,
  'Connected · webhook #4471 · write access confirmed',
  `${repo.value.packageManager} · ${repo.value.testRunner} · ${repo.value.testCount.toLocaleString()} tests found`,
  `${jobCount.value} passed in ${trialDuration.value}`,
  `Enabled · ${jobCount.value} gate every merge`,
]);
function phase(index: number): 'error' | 'success' | undefined {
  if (index === 0 && repositoryError.value || index === 1 && pipelineError.value || index === 4 && failed.value) return 'error';
  return index < active.value ? 'success' : undefined;
}
</script>

<template>
  <Layout height="fill" :content-width="800" :padding="5">
    <template #header>
      <LayoutHeader :has-divider="false">
        <VStack :gap="0.5">
          <Heading :level="1">Set up continuous integration</Heading>
          <Text type="supporting" color="secondary">Answer the first two steps and the rest check themselves.</Text>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent>
        <VStack :gap="6">
          <VisuallyHidden as="div" aria-live="polite">
            {{ active >= STEP_META.length ? 'Continuous integration is on.' :
              autoState != null ? `${STEP_META[active]?.label}: ${failed ? 'failed' : 'running'}` :
              active === 5 ? 'All checks passed. Ready to review and enable.' : '' }}
          </VisuallyHidden>
          <Stepper :active-step="active" orientation="vertical" density="compact"
            label="Continuous integration setup progress" :on-step-click="goTo">
            <Step v-for="(meta, index) in STEP_META" :key="meta.label" :step="index" :label="meta.label"
              :status="phase(index)" :is-disabled="index > active">
              <template v-if="index === active && autoState" #indicator>
                <Icon v-if="failed" icon="error" size="sm" />
                <Spinner v-else size="sm" shade="inherit" />
              </template>
              <template v-if="index < active" #end-content>
                <HStack :gap="3" h-align="end">
                  <Text type="supporting" color="secondary" :max-lines="1">{{ summaries[index] }}</Text>
                  <Text type="supporting" color="accent" text-wrap="nowrap">{{ meta.kind === 'auto' ? 'Run again' : 'Edit' }}</Text>
                </HStack>
              </template>
              <FormLayout v-if="index === active && index === 0" default-optionality="optional">
                <Selector v-model:value="repoId" label="Repository" :options="repoOptions"
                  :description="`${repo.description} Default branch is ${repo.branch}.`" />
                <CheckboxList v-model:value="triggers" label="Run the pipeline on" density="compact"
                  description="Every event you pick costs build minutes, so start with the one that gates a merge."
                  :status="repositoryError">
                  <CheckboxListItem v-for="trigger in TRIGGERS" :key="trigger.id" :value="trigger.id"
                    :label="trigger.label" :description="trigger.description" />
                </CheckboxList>
                <HStack :gap="2" v-align="center">
                  <Button label="Continue" variant="primary" @click="proceed" />
                  <FieldStatus v-if="repositoryError" type="error" variant="detached" message="One problem above needs fixing first." />
                </HStack>
              </FormLayout>
              <FormLayout v-else-if="index === active && index === 1" default-optionality="optional">
                <CheckboxList v-model:value="jobs" label="Jobs" density="compact" :status="pipelineError"
                  description="They run in parallel on one machine, so the largest appetite sets the size you need.">
                  <CheckboxListItem v-for="job in JOBS" :key="job.id" :value="job.id"
                    :label="job.label" :description="job.description" />
                </CheckboxList>
                <RadioList v-model:value="runnerId" label="Runner" description="Charged per minute while a job is running.">
                  <RadioListItem v-for="option in RUNNERS" :key="option.id" :value="option.id"
                    :label="`${option.label} · ${option.memoryGB} GB`" :description="`${option.cores} cores, ${option.rate} per minute.`" />
                </RadioList>
                <Selector v-model:value="nodeVersion" label="Node version" :options="nodeVersions"
                  description="Used for every job unless a job overrides it." />
                <HStack :gap="2" v-align="center">
                  <Button label="Start checks" variant="primary" @click="proceed" />
                  <Button label="Back" variant="ghost" @click="goTo(0)" />
                  <FieldStatus v-if="pipelineError" type="error" variant="detached" message="One problem above needs fixing first." />
                </HStack>
              </FormLayout>
              <VStack v-else-if="index === active && autoState" :gap="4">
                <Stepper :active-step="autoState.done" orientation="vertical" density="compact" indicator-position="on-track"
                  :label="`${meta.label} checks`" class="inline-wizard__checks">
                  <Step v-for="(check, checkIndex) in activeChecks" :key="check.id" :step="checkIndex" :label="check.label"
                    :status="checkIndex < autoState.done ? 'success' : checkIndex === autoState.done && failed ? 'error' : undefined">
                    <template v-if="checkIndex === autoState.done" #indicator>
                      <Icon v-if="failed" icon="error" size="sm" />
                      <Spinner v-else size="sm" shade="inherit" />
                    </template>
                  </Step>
                </Stepper>
                <Banner v-if="failed && starved" status="error" :title="`${starved.label} ran out of memory`"
                  :description="`The job asked for ${starved.memoryGB} GB and the ${runner.label.toLowerCase()} runner has ${runner.memoryGB} GB. Size the runner up, or drop the job from the pipeline.`">
                  <template #end-content><Button label="Back to the pipeline" variant="secondary" size="sm" @click="goTo(1)" /></template>
                </Banner>
              </VStack>
              <FormLayout v-else-if="index === active && index === 5" default-optionality="optional">
                <Card variant="muted" :padding="4">
                  <MetadataList orientation="vertical">
                    <MetadataListItem label="Repository">{{ repo.name }}</MetadataListItem>
                    <MetadataListItem label="Triggers">{{ triggerSummary }}</MetadataListItem>
                    <MetadataListItem label="Runner">{{ runner.label }}, {{ runner.memoryGB }} GB · Node {{ nodeVersion }}</MetadataListItem>
                    <MetadataListItem label="Toolchain">{{ repo.packageManager }} · {{ repo.testRunner }}, {{ repo.testCount.toLocaleString() }} tests</MetadataListItem>
                  </MetadataList>
                </Card>
                <Switch v-model:value="strictBranches" label="Require branches to be up to date before merging"
                  label-position="start" label-spacing="spread" />
                <HStack :gap="2">
                  <Button label="Enable continuous integration" variant="primary" @click="proceed" />
                  <Button label="Back" variant="ghost" @click="goTo(4)" />
                </HStack>
              </FormLayout>
            </Step>
          </Stepper>
          <Text v-if="failed" type="supporting" color="secondary">
            Setup is paused at the failed step above. Fix what it found and the remaining checks will pick up from there.
          </Text>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.inline-wizard__checks { margin-inline-start: -28px; }
</style>
