<script setup lang="ts">
import {computed, nextTick, reactive, ref} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {DateInput, type ISODateString} from '@syntrofic/core/DateInput';
import {Divider} from '@syntrofic/core/Divider';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {FileInput} from '@syntrofic/core/FileInput';
import {FormLayout} from '@syntrofic/core/FormLayout';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Step, Stepper} from '@syntrofic/core/Stepper';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import GalleryPhoto from '../shared/GalleryPhoto.vue';
import {AGREEMENTS, CATEGORIES, CHAPTERS, CURRENCIES, FIELD_HELP, LANGUAGES, MAX_CATEGORIES, MIN_DESCRIPTION, STEPS, TERRITORIES, TOTAL_RUNTIME} from './data';

// The upstream docsite's server render uses the desktop shell for these
// previews; starting with the desktop default keeps the first client render
// identical, and the media query still corrects narrower viewports on mount.
const hasRail = useMediaQuery('(min-width: 1000px)', true);
const hasGuidance = useMediaQuery('(min-width: 1320px)', true);
const step = ref(1);
const attempted = reactive(new Set([0]));
const form = ref<HTMLElement | null>(null);
const help = ref<string | null>(null);
const toast = useToast();
const stages = STEPS;
const current = computed(() => stages[step.value] ?? stages[0]);
const tips = FIELD_HELP as Readonly<Partial<Record<string, readonly string[]>>>;
const guidance = computed(() => (help.value ? tips[help.value] : undefined) ?? current.value.help);
const fields = reactive({
  authorName: 'Imogen Hale', penName: '',
  bio: 'Imogen Hale writes quiet thrillers about people who notice too much. She lives in Bristol with a badly behaved lurcher.',
  authorSite: 'imogenhale.co.uk', title: 'Words She Never Said', subtitle: '', edition: '',
  series: 'The Aldergate Files', seriesNumber: 2 as number | null,
  hasCover: true, coverFile: null as File | File[] | null,
  blurb: 'When a retired stenographer starts receiving transcripts of conversations she never had, the only person who believes her is the detective who put her husband away.',
  language: 'en' as string | null, categories: ['mystery', 'literary'],
  scope: 'worldwide', territories: ['us', 'uk', 'eu'], releaseDate: '2026-10-06' as ISODateString | undefined,
  price: 18.99 as number | null, salesModel: 'both', isExplicit: false, allowsLending: true,
  isStripeLinked: false, currency: 'usd' as string | null, accepted: [] as string[], isConfirmed: false,
});
const languageOptions = [...LANGUAGES];
const categoryOptions = [...CATEGORIES];
const territoryOptions = [...TERRITORIES];
const currencyOptions = [...CURRENCIES];
const errors = computed(() => {
  const profile: Record<string, string> = {};
  const details: Record<string, string> = {};
  const distribution: Record<string, string> = {};
  const payouts: Record<string, string> = {};
  const finalize: Record<string, string> = {};
  if (!fields.authorName.trim()) profile.authorName = 'Enter the name readers should see.';
  if (fields.bio.trim().length < 40) profile.bio = 'Write at least a sentence or two — 40 characters minimum.';
  if (!fields.title.trim()) details.title = 'Enter the title as it should appear in the store.';
  if (!fields.hasCover && fields.coverFile == null) details.cover = 'A book cannot go on sale without cover art.';
  if (fields.blurb.trim().length < MIN_DESCRIPTION) details.blurb = `Descriptions need at least ${MIN_DESCRIPTION} characters. ${MIN_DESCRIPTION - fields.blurb.trim().length} to go.`;
  if (!fields.categories.length) details.categories = 'Pick at least one category.';
  else if (fields.categories.length > MAX_CATEGORIES) details.categories = `Pick at most ${MAX_CATEGORIES} categories.`;
  if (fields.series.trim() && (fields.seriesNumber ?? 0) < 1) details.seriesNumber = 'Books in a series are numbered from 1.';
  if (fields.scope === 'selected' && !fields.territories.length) distribution.territories = 'Choose at least one territory.';
  if (!fields.releaseDate) distribution.releaseDate = 'Pick a release date.';
  if (fields.price == null || fields.price < .99 || fields.price > 99) distribution.price = 'List price must be between $0.99 and $99.00.';
  if (!fields.isStripeLinked) payouts.stripe = 'Link a Stripe account to receive payouts.';
  const missing = AGREEMENTS.filter(agreement => !fields.accepted.includes(agreement.value));
  if (missing.length) payouts.agreements = `Accept the ${missing.map(agreement => agreement.label).join(', ')} to continue.`;
  if (!fields.isConfirmed) finalize.confirm = 'Confirm the audio is final before submitting.';
  return [profile, details, distribution, payouts, finalize];
});
const currentErrors = computed(() => attempted.has(step.value) ? errors.value[step.value] ?? {} : {});
function status(key: string) {
  const message = currentErrors.value[key];
  return message ? {type: 'error' as const, message} : undefined;
}
function goTo(index: number): void {
  if (index < 0 || index >= stages.length) return;
  if (index > step.value) attempted.add(step.value);
  step.value = index;
  help.value = null;
}
function focusError(keys: string[]): void {
  void nextTick(() => {
    for (const key of keys) {
      const control = form.value?.querySelector<HTMLElement>(`[data-wizard-field="${key}"] :is(input:not([type="hidden"]),textarea,button,[tabindex="0"])`);
      if (control) { control.focus(); break; }
    }
  });
}
function next(): void {
  attempted.add(step.value);
  const issues = Object.keys(errors.value[step.value] ?? {});
  if (issues.length) { focusError(issues); return; }
  if (step.value < stages.length - 1) { goTo(step.value + 1); return; }
  const firstBroken = errors.value.findIndex(entry => Object.keys(entry).length > 0);
  if (firstBroken >= 0) {
    attempted.add(firstBroken);
    goTo(firstBroken);
    focusError(Object.keys(errors.value[firstBroken] ?? {}));
  } else {
    demo('your audiobook would be submitted for review here', 'submit-review');
  }
}
function focusHelp(event: FocusEvent): void {
  help.value = event.target instanceof Element
    ? event.target.closest<HTMLElement>('[data-wizard-field]')?.dataset.wizardField ?? null : null;
}
function clearHelp(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && form.value?.contains(event.relatedTarget)) return;
  help.value = null;
}
function updateCover(nextFile: File | File[] | null): void {
  fields.coverFile = nextFile;
  if (nextFile) fields.hasCover = true;
}
function demo(body: string, id: string): void {
  toast({body: `Demo: ${body}`, uniqueID: id});
}
const review = computed(() => [
  ['Title', fields.title.trim() || '—'], ['Author', fields.penName.trim() || fields.authorName.trim() || '—'],
  ['Series', fields.series.trim() ? `${fields.series}, book ${fields.seriesNumber ?? ''}` : 'Standalone'],
  ['Language', LANGUAGES.find(option => option.value === fields.language)?.label ?? fields.language],
  ['Categories', CATEGORIES.filter(option => fields.categories.includes(option.value)).map(option => option.label).join(', ') || '—'],
  ['Availability', fields.scope === 'worldwide' ? 'Worldwide' : fields.scope === 'exclusive' ? 'Exclusive, 12 months' : `${fields.territories.length} territories`],
  ['Release date', fields.releaseDate ?? '—'], ['List price', `$${(fields.price ?? 0).toFixed(2)} ${fields.currency ?? ''}`],
  ['Advisory', fields.isExplicit ? 'Explicit content' : 'None'], ['Library lending', fields.allowsLending ? 'Allowed' : 'Not allowed'],
]);
</script>

<template>
  <Layout height="fill" :padding="4">
    <template #header>
      <LayoutHeader has-divider>
        <VStack :gap="4">
          <HStack :gap="3" wrap="wrap" v-align="center">
            <Text type="label" class="vertical-wizard__title">Publish audiobook</Text>
            <Button label="Cancel" variant="ghost" @click="demo('leaving the audiobook flow would return you to the app here', 'cancel-audiobook')" />
            <Button label="Save &amp; exit" variant="secondary" @click="demo('the draft would be saved here', 'save-exit')" />
          </HStack>
          <Stepper v-if="!hasRail" :active-step="step" label="Publishing progress" :onStepClick="goTo">
            <Step v-for="(stage, index) in stages" :key="stage.label" :step="index" :label="stage.label" indicator="number"
              :status="attempted.has(index) && Object.keys(errors[index] ?? {}).length ? 'error' : undefined" />
          </Stepper>
        </VStack>
      </LayoutHeader>
    </template>
    <template v-if="hasRail" #start>
      <LayoutPanel :width="300">
        <Stepper :active-step="step" orientation="vertical" label="Publishing progress" :onStepClick="goTo">
          <Step v-for="(stage, index) in stages" :key="stage.label" :step="index" :label="stage.label"
            :description="stage.description" indicator="number"
            :status="attempted.has(index) && Object.keys(errors[index] ?? {}).length ? 'error' : undefined" />
        </Stepper>
      </LayoutPanel>
    </template>
    <template v-if="hasGuidance" #end>
      <LayoutPanel :width="300" role="complementary" label="Field guidance">
        <Heading :level="5" :accessibility-level="2">Helpful tips</Heading>
        <ul class="vertical-wizard__tips">
          <li v-for="tip in guidance" :key="tip"><Text type="body" color="secondary">{{ tip }}</Text></li>
        </ul>
      </LayoutPanel>
    </template>
    <template #content>
      <LayoutContent>
        <div ref="form" class="vertical-wizard__form" @focusin="focusHelp" @focusout="clearHelp">
          <VStack :gap="6">
            <VStack :gap="1">
              <Heading :level="1">{{ current.label }}</Heading>
              <Text type="body" color="secondary">{{ current.description }}</Text>
              <Text type="supporting" color="secondary">Fields marked required must be filled before you can continue.</Text>
            </VStack>
            <FormLayout v-if="step === 0" default-optionality="optional">
              <div data-wizard-field="authorName"><TextInput v-model:value="fields.authorName" label="Display name" is-required :status="status('authorName')" /></div>
              <div data-wizard-field="penName"><TextInput v-model:value="fields.penName" label="Pen name" /></div>
              <div data-wizard-field="bio"><TextArea v-model:value="fields.bio" label="Author bio" is-required :status="status('bio')" /></div>
              <TextInput v-model:value="fields.authorSite" label="Website" />
            </FormLayout>
            <FormLayout v-else-if="step === 1" default-optionality="optional">
              <div data-wizard-field="title"><TextInput v-model:value="fields.title" label="Book title" is-required description="Enter the title exactly as it should appear in the store." :status="status('title')" /></div>
              <VStack :gap="2" data-wizard-field="cover">
                <Text type="label">Cover image</Text>
                <Text type="supporting" color="secondary">1200 × 1800 px or larger, JPG or PNG, under 5 MB.</Text>
                <HStack :gap="4" v-align="start" wrap="wrap">
                  <div v-if="fields.hasCover" class="vertical-wizard__cover">
                    <GalleryPhoto :ratio="2 / 3" src="/template-assets/illustrative-vertical-1.jpg"
                      :alt="`Current cover art for ${fields.title.trim() || 'this book'}`" />
                  </div>
                  <VStack :gap="3" class="vertical-wizard__cover-controls">
                    <FileInput label="Cover image" is-label-hidden mode="dropzone" accept="image/png,image/jpeg"
                      :max-size="5 * 1024 * 1024" :value="fields.coverFile"
                      :placeholder="fields.hasCover ? 'Drop a new cover, or click to browse' : 'Drop a cover here, or click to browse'"
                      @update:value="updateCover" />
                    <HStack :gap="2" wrap="wrap">
                      <Button label="Crop image" variant="secondary" size="sm" :is-disabled="!fields.hasCover"
                        @click="demo('the cover crop would open here', 'crop-cover')" />
                      <Button label="Preview on device" variant="ghost" size="sm" :is-disabled="!fields.hasCover"
                        @click="demo('the device preview would open here', 'preview-device')" />
                      <Button v-if="fields.hasCover" label="Remove cover" variant="ghost" size="sm"
                        @click="fields.hasCover = false; fields.coverFile = null" />
                    </HStack>
                  </VStack>
                </HStack>
                <FieldStatus v-if="currentErrors.cover" type="error" variant="detached" :message="currentErrors.cover" />
              </VStack>
              <div data-wizard-field="subtitle"><TextInput v-model:value="fields.subtitle" label="Subtitle" description="A short line that complements the title." /></div>
              <Grid :columns="{minWidth: 180}" :gap="3">
                <div data-wizard-field="edition"><TextInput v-model:value="fields.edition" label="Edition" /></div>
                <Selector v-model:value="fields.language" label="Language" :options="languageOptions" />
                <div data-wizard-field="series"><TextInput v-model:value="fields.series" label="Series" description="We create the series if it does not exist yet." /></div>
                <div data-wizard-field="seriesNumber"><NumberInput v-model:value="fields.seriesNumber" label="Number in series" description="Where this book falls in the reading order." :status="status('seriesNumber')" /></div>
              </Grid>
              <div data-wizard-field="blurb"><TextArea v-model:value="fields.blurb" label="Description" is-required :rows="5" :max-length="2000" description="The blurb readers see. Lead with the hook, not the genre." :status="status('blurb')" /></div>
              <MultiSelector v-model:value="fields.categories" label="Categories" is-required :options="categoryOptions" trigger-display="badges" description="Choose up to 3. The first one decides which charts the book appears in." :status="status('categories')" />
            </FormLayout>
            <FormLayout v-else-if="step === 2" default-optionality="optional">
              <RadioList v-model:value="fields.scope" label="Where the book is sold">
                <RadioListItem value="worldwide" label="Worldwide" description="Available everywhere the store operates." />
                <RadioListItem value="selected" label="Selected territories" description="Useful when print or audio rights are already licensed elsewhere." />
                <RadioListItem value="exclusive" label="Exclusive to this store" description="Higher revenue share, but the book cannot be sold elsewhere for 12 months." />
              </RadioList>
              <MultiSelector v-if="fields.scope === 'selected'" v-model:value="fields.territories"
                label="Territories" :options="territoryOptions" has-select-all trigger-display="badges" :status="status('territories')" />
              <Grid :columns="{minWidth: 180}" :gap="3">
                <div data-wizard-field="releaseDate"><DateInput v-model:value="fields.releaseDate" label="Release date" is-required :status="status('releaseDate')" /></div>
                <div data-wizard-field="price"><NumberInput v-model:value="fields.price" label="List price" :step="0.01" :status="status('price')" /></div>
              </Grid>
              <SegmentedControl v-model:value="fields.salesModel" label="Sales model">
                <SegmentedControlItem value="purchase" label="Purchase" />
                <SegmentedControlItem value="subscription" label="Subscription" />
                <SegmentedControlItem value="both" label="Both" />
              </SegmentedControl>
              <Switch v-model:value="fields.isExplicit" label="Contains explicit content" label-position="start" label-spacing="spread" />
              <Switch v-model:value="fields.allowsLending" label="Allow library lending" label-position="start" label-spacing="spread" />
            </FormLayout>
            <FormLayout v-else-if="step === 3" default-optionality="optional">
              <Card :padding="4" data-wizard-field="stripe">
                <HStack :gap="3" v-align="center" wrap="wrap">
                  <VStack :gap="1" class="vertical-wizard__title">
                    <HStack :gap="2" v-align="center">
                      <Text type="label">Stripe account</Text>
                      <StatusDot :variant="fields.isStripeLinked ? 'success' : 'warning'" :label="fields.isStripeLinked ? 'Linked' : 'Not linked'" />
                    </HStack>
                    <Text type="supporting" color="secondary">
                      {{ fields.isStripeLinked ? 'Payouts go to Imogen Hale · **** 4417, on the 15th of each month.' :
                        'Royalties are held until an account is linked. Linking takes about two minutes.' }}
                    </Text>
                  </VStack>
                  <Button :label="fields.isStripeLinked ? 'Manage' : 'Connect Stripe'"
                    :variant="fields.isStripeLinked ? 'secondary' : 'primary'" @click="fields.isStripeLinked = !fields.isStripeLinked" />
                </HStack>
              </Card>
              <FieldStatus v-if="currentErrors.stripe" type="error" variant="detached" :message="currentErrors.stripe" />
              <Selector v-model:value="fields.currency" label="Payout currency" :options="currencyOptions"
                description="Conversion happens at the rate on the payout date." />
              <Divider />
              <CheckboxList v-model:value="fields.accepted" label="Agreements"
                description="All three are required before a book can be submitted." :status="status('agreements')">
                <CheckboxListItem v-for="agreement in AGREEMENTS" :key="agreement.value" v-bind="agreement" />
              </CheckboxList>
            </FormLayout>
            <VStack v-else :gap="5">
              <Banner status="info" title="Review takes up to 5 business days"
                description="You can keep editing metadata while the book is in review. Replacing the audio restarts it." />
              <VStack :gap="3">
                <HStack h-align="between">
                  <Text type="label">Audio processing</Text>
                  <Text type="supporting" color="secondary">{{ CHAPTERS.length }} chapters · {{ TOTAL_RUNTIME }}</Text>
                </HStack>
                <ProgressBar label="Audio processing" is-label-hidden :value="100" variant="success" has-value-label />
                <Divider />
                <HStack v-for="chapter in CHAPTERS" :key="chapter.title" :gap="3" h-align="between">
                  <Text type="body">{{ chapter.title }}</Text>
                  <Text type="supporting" color="secondary">{{ chapter.duration }}</Text>
                </HStack>
              </VStack>
              <Divider />
              <MetadataList columns="multi">
                <MetadataListItem v-for="([label, value], index) in review" :key="index" :label="label ?? ''">{{ value }}</MetadataListItem>
              </MetadataList>
              <Divider />
              <div data-wizard-field="confirm">
                <CheckboxInput :value="fields.isConfirmed" :status="status('confirm')"
                  label="This is the final audio. I understand replacing it restarts review."
                  @update:value="fields.isConfirmed = $event === true" />
              </div>
            </VStack>
          </VStack>
        </div>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter has-divider>
        <HStack :gap="3" h-align="between" class="vertical-wizard__form">
          <Button label="Back" variant="secondary" :is-disabled="step === 0" @click="goTo(step - 1)" />
          <Button :label="step === stages.length - 1 ? 'Submit for review' : 'Continue'" variant="primary" @click="next" />
        </HStack>
      </LayoutFooter>
    </template>
  </Layout>
</template>

<style scoped>
.vertical-wizard__form { max-inline-size: 640px; margin-inline: auto; }
.vertical-wizard__title, .vertical-wizard__cover-controls { flex: 1; }
.vertical-wizard__cover-controls { min-inline-size: min(100%, 250px); }
.vertical-wizard__cover { inline-size: 140px; }
.vertical-wizard__tips { padding-inline-start: var(--spacing-4); }
</style>
