<script setup lang="ts">
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import CourseEnrollRail from './CourseEnrollRail.vue';
import CourseStarRating from './CourseStarRating.vue';
import {ASPECTS, COURSE, FAQS, INSTRUCTOR, MODULES, REVIEWS} from './data';

const showToast = useToast();
const facts = [
  {icon: 'clock', label: COURSE.runtime},
  {icon: 'viewColumns', label: COURSE.lessonCount + ' lessons'},
  {icon: 'info', label: COURSE.language},
  {icon: 'calendar', label: 'Self-paced or cohort'},
];
const instructorFacts = [
  INSTRUCTOR.learners + ' learners',
  INSTRUCTOR.courses + ' courses',
  INSTRUCTOR.rating + ' instructor rating',
];
const syllabusOpen = [MODULES[0].id];

function demo(uniqueID: string, body: string) {
  showToast({body: 'Demo: ' + body, uniqueID});
}
</script>

<template>
  <Layout height="fill" :content-width="1200">
    <template #content>
      <LayoutContent role="main" :padding="6">
        <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="6">
          <VStack :gap="4">
            <VStack :gap="4">
              <VStack :gap="2">
                <HStack :gap="2" v-align="center">
                  <Badge variant="warning" label="Bestseller" />
                  <Badge :label="COURSE.level" />
                </HStack>
                <Heading :level="1" :max-lines="3">{{ COURSE.title }}</Heading>
                <HStack :gap="2" v-align="center" wrap="wrap">
                  <CourseStarRating :rating="COURSE.rating" :count="COURSE.ratingCount" />
                  <Text type="body" color="secondary">· {{ COURSE.learnerCount }} learners</Text>
                </HStack>
              </VStack>
              <AspectRatio :ratio="16 / 9">
                <img class="tpl-course-poster" src="/template-assets/light-working-horizontal-1.png"
                  alt="Course preview: a laptop showing the extraction pipeline built in the project" />
              </AspectRatio>
              <HStack :gap="5" v-align="center" wrap="wrap">
                <HStack v-for="fact in facts" :key="fact.label" :gap="1" v-align="center">
                  <Icon :icon="fact.icon" size="sm" />
                  <Text type="body" color="secondary">{{ fact.label }}</Text>
                </HStack>
              </HStack>
            </VStack>
            <Section :padding="6">
              <VStack :gap="4">
                <Heading :level="2">About this course</Heading>
                <Text type="body">{{ COURSE.about }}</Text>
                <VStack :gap="2">
                  <Text type="label">Skills you practice</Text>
                  <HStack :gap="2" wrap="wrap"><Badge v-for="skill in COURSE.skills" :key="skill" :label="skill" /></HStack>
                </VStack>
              </VStack>
            </Section>
            <Section :padding="6">
              <VStack :gap="4">
                <HStack :gap="2" v-align="center" h-align="between" wrap="wrap">
                  <Heading :level="2">Syllabus</Heading>
                  <Text type="supporting" color="secondary">{{ MODULES.length }} modules · {{ COURSE.lessonCount }} lessons</Text>
                </HStack>
                <CollapsibleGroup type="multiple" :default-value="syllabusOpen">
                  <Collapsible v-for="module in MODULES" :key="module.id" :value="module.id">
                    <template #trigger>
                      <VStack :gap="1">
                        <Text type="large" weight="bold">{{ module.title }}</Text>
                        <Text type="supporting" color="secondary">{{ module.meta }}</Text>
                      </VStack>
                    </template>
                    <VStack :gap="2">
                      <HStack v-for="lesson in module.lessons" :key="lesson.title" :gap="2" v-align="center" h-align="between">
                        <HStack :gap="2" v-align="center">
                          <span aria-hidden="true">▹</span>
                          <Text type="body">{{ lesson.title }}</Text>
                        </HStack>
                        <Text type="supporting" color="secondary" class="tpl-course-duration">{{ lesson.duration }}</Text>
                      </HStack>
                    </VStack>
                  </Collapsible>
                </CollapsibleGroup>
              </VStack>
            </Section>
            <Section :padding="6">
              <VStack :gap="4">
                <Heading :level="2">Your instructor</Heading>
                <Card :padding="5">
                  <VStack :gap="4">
                    <HStack :gap="4" v-align="start">
                      <Avatar :name="INSTRUCTOR.name" :src="INSTRUCTOR.portrait" size="xl" />
                      <VStack :gap="1">
                        <Text type="large" weight="bold">{{ INSTRUCTOR.name }}</Text>
                        <Text type="body" color="secondary">{{ INSTRUCTOR.role }}</Text>
                      </VStack>
                    </HStack>
                    <HStack :gap="5" v-align="center" wrap="wrap">
                      <Text v-for="fact in instructorFacts" :key="fact" type="body" color="secondary">{{ fact }}</Text>
                    </HStack>
                    <Text type="body">{{ INSTRUCTOR.bio }}</Text>
                    <HStack :gap="2" wrap="wrap">
                      <Button label="View full profile" @click="demo('profile', 'the instructor profile would open here')" />
                      <Button label="Follow" variant="ghost" @click="demo('follow', 'you would follow the instructor here')" />
                    </HStack>
                  </VStack>
                </Card>
              </VStack>
            </Section>
            <Section :padding="6">
              <VStack :gap="4">
                <HStack :gap="2" v-align="center" h-align="between" wrap="wrap">
                  <Heading :level="2">Reviews</Heading>
                  <Link href="#" type="supporting" color="secondary">How reviews work</Link>
                </HStack>
                <Card :padding="5">
                  <HStack :gap="5" v-align="center" wrap="wrap">
                    <VStack :gap="1">
                      <Text type="display-3">{{ COURSE.rating }}</Text>
                      <CourseStarRating :rating="COURSE.rating" />
                      <Text type="supporting" color="secondary">{{ COURSE.ratingCount.toLocaleString('en-US') }} reviews</Text>
                    </VStack>
                    <StackItem size="fill" class="tpl-course-aspects">
                      <VStack :gap="3">
                        <VStack v-for="aspect in ASPECTS" :key="aspect.label" :gap="1">
                          <HStack :gap="2" v-align="center" h-align="between">
                            <Text type="body" color="secondary">{{ aspect.label }}</Text>
                            <Text type="body" color="secondary">{{ aspect.score.toFixed(1) }}</Text>
                          </HStack>
                          <ProgressBar :label="aspect.label" is-label-hidden :value="aspect.score / 5 * 100" />
                        </VStack>
                      </VStack>
                    </StackItem>
                  </HStack>
                </Card>
                <Grid :columns="{minWidth: 280, max: 4, repeat: 'fit'}" :gap="4">
                  <Card v-for="review in REVIEWS" :key="review.name" :padding="4">
                    <VStack :gap="3">
                      <HStack :gap="2" v-align="center">
                        <Avatar :name="review.name" :src="review.avatar" size="sm" />
                        <VStack :gap="1">
                          <Text type="body" weight="bold">{{ review.name }}</Text>
                          <Text type="supporting" color="secondary">{{ review.date }}</Text>
                        </VStack>
                      </HStack>
                      <CourseStarRating :rating="review.rating" />
                      <Text type="body">{{ review.body }}</Text>
                      <HStack>
                        <Button :label="'Helpful (' + review.helpful + ')'" variant="ghost" size="sm"
                          @click="demo('helpful-' + review.name, 'your vote would be counted here')">
                          <template #icon><Icon icon="check" size="xsm" /></template>
                        </Button>
                      </HStack>
                    </VStack>
                  </Card>
                </Grid>
              </VStack>
            </Section>
            <Section :padding="6">
              <VStack :gap="4">
                <Heading :level="2">Common questions</Heading>
                <CollapsibleGroup type="multiple">
                  <Collapsible v-for="faq in FAQS" :key="faq.q" :value="faq.q">
                    <template #trigger><Text type="large" weight="bold">{{ faq.q }}</Text></template>
                    <Text type="body">{{ faq.a }}</Text>
                  </Collapsible>
                </CollapsibleGroup>
              </VStack>
            </Section>
          </VStack>
          <VStack :gap="4" class="tpl-course-enroll">
            <CourseEnrollRail />
          </VStack>
        </Grid>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-course-poster {width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-container);}
.tpl-course-enroll {position: sticky; top: var(--spacing-8); align-self: start;}
.tpl-course-duration {white-space: nowrap;}
.tpl-course-aspects {min-inline-size: min(100%, 140px);}
</style>
