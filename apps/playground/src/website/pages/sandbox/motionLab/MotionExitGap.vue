<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Grid} from '@syntrofic/core/Grid';
import {Heading, Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionLabComparePanes from './MotionLabComparePanes.vue';
import MotionLabDemoBody from './MotionLabDemoBody.vue';
import MotionLabDemoCard from './MotionLabDemoCard.vue';
import MotionLabTokenSlider from './MotionLabTokenSlider.vue';
import MotionLayerRig from './MotionLayerRig.vue';
import MotionDialogExitRig from './MotionDialogExitRig.vue';
import MotionNativePopoverProbe from './MotionNativePopoverProbe.vue';
import {motionLabHref} from './motionLabNavigation';
import {CORRECTED_EXIT_RULE, GUIDANCE_CONFLICTS} from './publishedGuidance';
import {EXIT_TRIAGE, LAYER_CONSUMERS, LAYER_CSS, LAYER_JS, RIGS} from './exitGapData';

const conflict = GUIDANCE_CONFLICTS.find(item => item.id === 'exit-optional');
const blocking = GUIDANCE_CONFLICTS.find(item => item.id === 'blocking');
const layerPanes = [
  {tone: 'before', label: 'Today — animates in, vanishes out'},
  {tone: 'after', label: 'Proposed — the exit retraces the entry'},
] as const;
const dialogPanes = [
  {tone: 'before', label: 'Today — no exit, scrim hard-cuts, focus returns immediately'},
  {tone: 'after', label: 'Proposed — panel and scrim both exit, focus waits'},
] as const;
</script>

<template>
  <MotionLabPageFrame title="The exit gap"
    intro="Eleven components animate in and vanish out, and the brief calls fixing all eleven the highest-leverage change in the audit. Checked against the sources it cites, most of them are already right: an exit earns its place when it aids orientation, and a surface the user has already looked away from does not qualify. What survives is narrower and still worth doing — useLayer cannot express an exit at all, which blocks the four or five surfaces that genuinely want one."
    decides="Which surfaces earn an animated exit, and what enter and exit cost on the ones that do.">
    <template #badges><Badge variant="warning" label="the brief overreaches here" /></template>

    <Banner v-if="conflict" status="warning" title="Not drift, and not a standoff — the sources settle this one">
      <template #description>
        <VStack :gap="2">
          <Text class="exit-gap__quote"><em>“{{ conflict.published }}”</em></Text>
          <Text>{{ conflict.reading }}</Text>
          <Text>So this is not the usual which-document-wins problem. The brief’s own reference says high-frequency UI often should not animate its exit, and the published page says the same thing about the same surfaces. The rule the sources support is narrower:</Text>
          <Text class="exit-gap__quote"><em>{{ CORRECTED_EXIT_RULE }}</em></Text>
          <Text>Criterion 7 has been narrowed to match, which also resolves a contradiction inside the rubric: Tooltip is high-frequency enough that criterion 2 says give it no motion, while criterion 7 as written made an instant dismissal a blocker. Both could not hold.</Text>
        </VStack>
      </template>
      <template #end-content><Link :href="motionLabHref('/pages/motion-lab/published/')">All conflicts</Link></template>
    </Banner>

    <MotionLabDemoCard title="Tune the presence budget" question="These two values drive every pane on this page, and every layer demo in the lab.">
      <MotionLabDemoBody>
        <MotionLabTokenSlider token="--duration-enter" label="enter" :max="600" />
        <MotionLabTokenSlider token="--duration-exit" label="exit" :max="600" />
        <MotionLabTokenSlider token="--duration-overlay" label="overlay" :max="900" />
        <Text type="supporting" color="secondary">Exit ships shorter than enter, which is beUI’s rule — old content should leave faster than new arrives. Treat it as a default rather than a law. Emil scopes asymmetric timing to system responses versus deliberate actions, and a dialog the user chose to close and is watching may want the full enter duration. Drag them equal and judge it per surface rather than globally.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Which of the eleven actually earn an exit"
      question="Orientation is the test, not presence. Three of these are named in the published page as instant-dismissal surfaces — the rest is judgement, so argue with it.">
      <MotionLabDemoBody>
        <VStack :gap="2" style="width: 100%">
          <HStack v-for="row in EXIT_TRIAGE" :key="row.surface" :gap="3" v-align="start">
            <Badge :variant="row.earns ? 'success' : 'neutral'" :label="row.earns ? 'earns one' : 'instant is fine'" />
            <VStack :gap="0.5">
              <HStack :gap="2" v-align="center" wrap="wrap">
                <Text weight="semibold">{{ row.surface }}</Text>
                <Badge v-if="row.named" variant="warning" label="named in the docs" />
              </HStack>
              <Text type="supporting" color="secondary">{{ row.why }}</Text>
            </VStack>
          </HStack>
        </VStack>
        <Text type="supporting" color="secondary">Four surfaces earn an exit and seven do not, which inverts the brief’s framing: the fix is not eleven components short of a dismissal animation, it is a shared primitive that cannot express one for the four that want it. The work is the same size. The justification, and the rubric gate that follows from it, are not.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <Heading :level="2">What an exit looks like on a surface that may not want one</Heading>
    <Text color="secondary">All four demos below are surfaces the triage puts in the “instant is fine” column, and three are named in the published page. They are still worth looking at — you cannot judge whether a dismissal aids orientation without seeing the alternative — but read them as the question rather than the fix. The card that follows them, Dialog, is the clear case for.</Text>
    <MotionLabDemoCard v-for="rig in RIGS" :key="rig.title" :title="rig.title" :question="rig.question">
      <template #badges><Badge :label="rig.subtitle" /></template>
      <MotionLabComparePanes :panes="layerPanes">
        <template #before><MotionLayerRig mode="before" :label="rig.title" :trigger-label="rig.triggerLabel" :trigger="rig.trigger" :origin="rig.origin" /></template>
        <template #after><MotionLayerRig mode="after" :label="rig.title" :trigger-label="rig.triggerLabel" :trigger="rig.trigger" :origin="rig.origin" /></template>
      </MotionLabComparePanes>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="Dialog, AlertDialog, CommandPalette"
      question="Two separate bugs in one surface: the panel has no exit, and the backdrop has no transition at all. Watch the focus ring on the trigger.">
      <template #badges><Badge variant="error" label="focus races the exit" /></template>
      <MotionLabComparePanes :panes="dialogPanes">
        <template #before><MotionDialogExitRig mode="before" /></template>
        <template #after><MotionDialogExitRig mode="after" /></template>
      </MotionLabComparePanes>
      <MotionLabDemoBody>
        <Text type="supporting" color="secondary">In the left pane the focus ring lights the instant the dialog closes, while the dialog is still on screen. With a real exit animation that means focus moves — and the page may scroll — mid-animation. The brief lists this as a risk; here it is a thing you can watch, and it has to be settled before the Dialog work starts rather than after.</Text>
      </MotionLabDemoBody>
    </MotionLabDemoCard>

    <MotionLabDemoCard title="The technique, running natively in this browser"
      question="Is the platform enough, or does the shared primitive need a JS fallback? This card answers it for real — nothing here is simulated.">
      <MotionLabDemoBody><MotionNativePopoverProbe /></MotionLabDemoBody>
    </MotionLabDemoCard>

    <VStack :gap="3">
      <Heading :level="2">What one change buys</Heading>
      <Card :padding="4">
        <VStack :gap="2">
          <Text>Every component below is a <code>useLayer</code> consumer, so all of them inherit a dismissal animation from a single definition. That is the leverage — and it is also the risk, because it is one change to the code path that owns dismissal.</Text>
          <HStack :gap="1" wrap="wrap"><Badge v-for="name in LAYER_CONSUMERS" :key="name" :label="name" /></HStack>
        </VStack>
      </Card>
      <CodeBlock language="css" title="layerAnimations — one definition, eleven consumers" :code="LAYER_CSS" has-copy-button />
      <CodeBlock language="tsx" title="useLayer — await the exit instead of hiding synchronously" :code="LAYER_JS" has-copy-button />
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">What this work has to be careful about</Heading>
      <Grid :columns="{minWidth: 300}" :gap="3">
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">Dismissal is load-bearing</Text>
          <Text type="supporting" color="secondary">Layer dismissal has its own invariants test for good reason. Keeping an element alive through its exit doubles the state matrix for focus return, outside-press and escape handling — and every one of those has to be tested against an element that is visible but already closing.</Text>
        </VStack></Card>
        <Card v-if="blocking" :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">The published page already warns about this</Text>
          <Text type="supporting" color="secondary">“{{ blocking.published }}” The answer has to be that the surface stops accepting input the moment dismissal starts, not when the animation ends. Write that into the primitive’s contract rather than leaving it to each consumer.</Text>
        </VStack></Card>
        <Card :padding="4"><VStack :gap="1.5">
          <Text weight="semibold">Motion is already fighting the automated gates</Text>
          <Text type="supporting" color="secondary">Two fixes landed this month to stop animation interfering with the accessibility audit and the visual-regression capture. More motion means more of this, and there is no documented policy for it. The lab’s reduced-motion switch doubles as the freeze mode a capture needs.</Text>
        </VStack></Card>
      </Grid>
    </VStack>
  </MotionLabPageFrame>
</template>

<style scoped>
.exit-gap__quote { max-width: 62ch; border-inline-start: 2px solid var(--color-border); padding-inline-start: 12px; }
</style>
