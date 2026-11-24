<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import { SAspectRatio, SAvatar, SBadge, SButton, SCard, SDisclosure, SGrid, SHeading, SIcon, SItem, SProgressBar, SRadio,
  SRadioGroup, SRating, SSegment, SSeparator, SSlider, SStack, SText, SToggleButton, useToast } from '../src'
import fixtures from './astryx-offerings-data.json'

const data = fixtures['course-detail']
const course = data.COURSE
const toast = useToast()
const pace = ref(7)
const start = ref('self-paced')
const cohort = ref(data.COHORTS[0].id)
const helpful = ref<Record<string, boolean>>({})
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const finish = computed(() => {
  const start = Date.UTC(2026, 2, 2)
  const days = Math.ceil(data.TOTAL_HOURS / pace.value * 7)
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(start + days * 86400000))
})
const modes = [{ value: 'self-paced', label: 'Self-paced' }, { value: 'cohort', label: 'Cohort' }]
function demo(text: string) { toast({ body: 'Demo: ' + text }) }
</script>

<template>
  <main class="astryx-course">
    <div class="astryx-course-grid">
      <SStack direction="vertical" :gap="24">
        <SStack direction="vertical" :gap="8">
          <SStack direction="horizontal" :gap="8" align="center"><SBadge tone="warning">Bestseller</SBadge><SText type="supporting">{{ course.level }} · {{ course.language }}</SText></SStack>
          <SHeading :level="1" :max-lines="3">{{ course.title }}</SHeading>
          <SStack direction="horizontal" align="center" :gap="8" wrap>
            <SRating :model-value="course.rating" :step="0.1" size="sm" readonly />
            <SText type="supporting">{{ course.rating }} ({{ course.ratingCount.toLocaleString('en-US') }} ratings) · {{ course.learnerCount }} learners</SText>
          </SStack>
        </SStack>
        <SAspectRatio :ratio="16 / 9" class="course-preview">
          <img src="/astryx-assets/light-working-horizontal-1.png" alt="Course preview: a laptop showing the extraction pipeline built in the project" />
          <SButton label="Preview this course" icon="template:play" size="lg" @click="demo('the course preview would play here')" />
        </SAspectRatio>
        <SStack direction="horizontal" :gap="16" wrap><SText type="label">{{ course.lessonCount }} lessons</SText><SText type="label">{{ course.runtime }}</SText>
          <SText type="label">{{ course.level }}</SText><SText type="label">{{ course.language }}</SText></SStack>
        <SSeparator />
        <SStack direction="vertical" :gap="12">
          <SHeading :level="2">About this course</SHeading>
          <SText type="body">{{ course.about }}</SText>
          <SStack direction="horizontal" :gap="4" wrap><SBadge v-for="skill in course.skills" :key="skill">{{ skill }}</SBadge></SStack>
        </SStack>
        <SSeparator />
        <SStack direction="vertical" :gap="12">
          <SStack direction="horizontal" align="center" justify="between">
            <SHeading :level="2">Syllabus</SHeading><SText type="supporting">{{ course.lessonCount }} lessons · {{ course.runtime }}</SText>
          </SStack>
          <SDisclosure v-for="(module, index) in data.MODULES" :key="module.id" :default-open="index === 0" :heading-level="3">
            <template #title><SStack direction="vertical"><SText type="body" weight="semibold">{{ module.title }}</SText><SText type="supporting">{{ module.meta }}</SText></SStack></template>
            <SItem v-for="lesson in module.lessons" :key="lesson.title" :label="lesson.title" icon="template:play">
              <template #end><SText type="supporting">{{ lesson.duration }}</SText></template>
            </SItem>
          </SDisclosure>
        </SStack>
        <SSeparator />
        <SStack direction="vertical" :gap="12">
          <SHeading :level="2">Your instructor</SHeading>
          <SStack direction="horizontal" :gap="12" align="center">
            <SAvatar :name="data.INSTRUCTOR.name" :src="data.INSTRUCTOR.portrait" :size="48" />
            <SStack direction="vertical"><SHeading :level="3">{{ data.INSTRUCTOR.name }}</SHeading><SText type="supporting">{{ data.INSTRUCTOR.role }}</SText></SStack>
          </SStack>
          <SText type="body">{{ data.INSTRUCTOR.bio }}</SText>
          <SStack direction="horizontal" :gap="12" wrap><SText type="label">{{ data.INSTRUCTOR.learners }} learners</SText>
            <SText type="label">{{ data.INSTRUCTOR.courses }} courses</SText><SText type="label">{{ data.INSTRUCTOR.rating }} instructor rating</SText></SStack>
        </SStack>
        <SSeparator />
        <SStack direction="vertical" :gap="12">
          <SStack direction="horizontal" align="center" justify="between">
            <SHeading :level="2">Reviews</SHeading><SButton label="See all reviews" variant="secondary" @click="demo('all reviews would open here')" />
          </SStack>
          <SGrid :min-column-width="210" :gap="12">
            <SProgressBar v-for="aspect in data.ASPECTS" :key="aspect.label" :label="aspect.label" :value="aspect.score" :max="5"
              :format-value="(value, max) => value.toFixed(1) + ' / ' + max" size="sm" />
          </SGrid>
          <SGrid :min-column-width="255" :gap="12">
            <SCard v-for="review in data.REVIEWS" :key="review.name" :padding="16">
              <SStack direction="vertical" :gap="8">
                <SStack direction="horizontal" :gap="8" align="center">
                  <SAvatar :src="review.avatar" :name="review.name" size="sm" />
                  <SStack direction="vertical"><SText type="label">{{ review.name }}</SText><SText type="supporting">{{ review.date }}</SText></SStack>
                </SStack>
                <SRating :model-value="review.rating" size="sm" readonly />
                <SText type="body">{{ review.body }}</SText>
                <SStack direction="horizontal"><SToggleButton v-model="helpful[review.name]" :label="'Helpful · ' + (review.helpful + Number(Boolean(helpful[review.name])))"
                  icon="template:hand-thumb-up" size="sm" /></SStack>
              </SStack>
            </SCard>
          </SGrid>
        </SStack>
        <SSeparator />
        <SStack direction="vertical" :gap="12">
          <SHeading :level="2">Common questions</SHeading>
          <SDisclosure v-for="question in data.FAQS" :key="question.q" :title="question.q" :heading-level="3"><SText type="body">{{ question.a }}</SText></SDisclosure>
        </SStack>
      </SStack>
      <aside aria-label="Enrollment" class="course-enroll">
        <SCard :padding="20">
          <SStack direction="vertical" :gap="16">
            <SStack direction="vertical" :gap="4">
              <SStack direction="horizontal" :gap="8" align="center">
                <SText type="display-3">{{ money.format(course.price) }}</SText>
                <SText type="body" color="secondary" strikethrough>{{ money.format(course.compareAt) }}</SText><SBadge tone="danger">Sale</SBadge>
              </SStack>
              <SText type="supporting">One-time purchase · yours to keep</SText>
            </SStack>
            <SButton label="Enroll now" icon="template:arrow-right" size="lg" @click="demo('enrollment would start here')" />
            <SButton label="Start lesson one free" icon="template:play" size="lg" variant="secondary" @click="demo('lesson one would play here')" />
            <SText type="supporting">30-day money-back guarantee</SText>
            <SSeparator />
            <SText type="label">Start</SText>
            <SSegment :model-value="start" label="Start mode" :items="modes" @update:model-value="start = $event ?? 'self-paced'" />
            <template v-if="start === 'self-paced'">
              <SSlider v-model="pace" label="Weekly pace" :min="data.PACE_MIN" :max="data.PACE_MAX"
                :marks="[{ value: data.PACE_MIN }, { value: data.PACE_MAX }]" :format-value="value => value + ' h/week'" />
              <SText type="supporting" aria-live="polite">At {{ pace }} h/week — {{ finish }}</SText>
            </template>
            <SRadioGroup v-else v-model="cohort" label="Cohort start">
              <SRadio v-for="option in data.COHORTS" :key="option.id" :value="option.id" :label="option.date" :description="option.detail" />
            </SRadioGroup>
            <SSeparator />
            <SText type="label">This course includes</SText>
            <SStack v-for="feature in data.INCLUDES" :key="feature" direction="horizontal" :gap="8" align="start">
              <SIcon name="check" size="sm" /><SText type="body" color="secondary">{{ feature }}</SText>
            </SStack>
          </SStack>
        </SCard>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.astryx-course { padding: var(--sy-astryx-spacing-6); container: astryx-course / inline-size; }
.astryx-course-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(17rem, 22rem); align-items: start; gap: 24px; }
.course-preview { position: relative; border-radius: var(--sy-astryx-radius-container); overflow: clip; }
.course-preview img { display: block; width: 100%; height: 100%; object-fit: cover; }
.course-preview :deep(button) { position: absolute; inset: auto auto 16px 16px; }
.course-enroll { position: sticky; inset-block-start: calc(var(--site-header-offset, 0px) + 16px); }
@container astryx-course (max-width: 760px) {
  .astryx-course-grid { grid-template-columns: minmax(0, 1fr); }
  .course-enroll { position: static; }
}
</style>
