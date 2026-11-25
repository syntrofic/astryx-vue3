<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Card} from '@syntrofic/core/Card';
import {Heading, Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import OverlayNote from './OverlayNote.vue';
import {ASection, Principle, SpecList, SystemCard} from './overlayAnalysisParts';

defineProps<{id: string}>();
</script>

<template>
  <div v-if="id === 'bottom-sheet'" :style="{display: 'flex', flexDirection: 'column', gap: '28px'}">
    <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
      <Heading :level="3">Designing the bottom sheet</Heading>
      <Text type="body" color="secondary">
        The interaction spec behind this prototype, distilled from the
        most-used bottom-sheet systems — Apple iOS, Google Material 3, Vaul
        (shadcn), Radix, and Ionic.
      </Text>
      <OverlayNote>
        A great bottom sheet is a <b>gesture system, not an animation</b>. The
        parts that matter: velocity-aware (flick) dismissal, a clean hand-off
        between inner scroll and sheet drag, reusing a real modal for
        focus/inert, and respecting the keyboard + safe areas. Detents and
        easing are the easy part.
      </OverlayNote>
    </div>

    <ASection title="What we shipped in this prototype">
      <OverlayNote>
        The decisions below are what this prototype actually implements — a
        record of where we landed, not just the aspiration. Anything not yet
        built is called out as an eng-handoff item.
      </OverlayNote>
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <Card>
          <Text type="label">Built &amp; interactive</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Single-detent by default (hug · capped · tall). Multi-detent
              is opt-in via snapPoints + defaultSnap.
            </Text>
            <Text type="supporting" color="secondary">
              · Detents animate the sheet&apos;s height (not a translated
              oversized sheet), so the scroll viewport and safe-area always
              fit on screen.
            </Text>
            <Text type="supporting" color="secondary">
              · Release is velocity-projected: multi-detent snaps to the
              nearest detent; single-detent flicks to dismiss or springs back.
            </Text>
            <Text type="supporting" color="secondary">
              · Upward drag on a single-detent sheet is clamped at rest (no
              rubber-band).
            </Text>
            <Text type="supporting" color="secondary">
              · Scroll ↔ drag hand-off: grabber always drags; body drags only
              at scrollTop 0 moving down.
            </Text>
            <Text type="supporting" color="secondary">
              · Min-height peek = the lowest detent; the grabber closes it by
              dragging/flicking past the peek — no close button.
            </Text>
            <Text type="supporting" color="secondary">
              · Modal by default (scrim dims + blocks). Non-modal is
              scenario-specific, not a per-sheet toggle; a peek is always
              non-modal.
            </Text>
            <Text type="supporting" color="secondary">
              · One sheet at a time — never a sheet on a sheet. Opening one
              closes any other; a surface that leads somewhere swaps content
              in place or opens a different surface type.
            </Text>
            <Text type="supporting" color="secondary">
              · Back-to-dismiss: Android / browser Back closes the sheet first
              via the History API.
            </Text>
            <Text type="supporting" color="secondary">
              · Safe-area bottom inset so footers and rows clear the home
              indicator; max-width 640px, centered for tablets.
            </Text>
          </div>
        </Card>
        <Card>
          <Text type="label">Deferred to eng handoff</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Reuse XDS <b>Dialog</b> as the a11y substrate (focus trap ·
              inert · Escape) instead of this hand-rolled role=dialog overlay.
            </Text>
            <Text type="supporting" color="secondary">
              · Keyboard handling — visualViewport lift and 100dvh sizing.
            </Text>
            <Text type="supporting" color="secondary">
              · prefers-reduced-motion fade fallback.
            </Text>
            <Text type="supporting" color="secondary">
              · Flourishes we intentionally skipped: background scaling,
              nested sheets.
            </Text>
          </div>
        </Card>
      </div>
    </ASection>

    <ASection title="How the most-used systems behave">
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <SystemCard
          name="Apple — iOS Sheets"
          ships="UIKit / SwiftUI"
          :points="[
            'medium / large detents + grabber',
            'rubber-band, velocity settle',
          ]"
          steal="Scroll at the top grows the sheet, then scrolls."
        />
        <SystemCard
          name="Google — Material 3"
          ships="Android / Compose"
          :points="['half / full expansion', 'drag handle + scrim tap']"
          steal="Cap max-width so it doesn't stretch on tablets."
        />
        <SystemCard
          name="Vaul"
          ships="React · shadcn Drawer"
          :points="[
            'arbitrary snap points',
            'velocity + momentum',
            'drags only at scrollTop 0',
          ]"
          steal="The whole gesture model — the web reference bar."
        />
        <SystemCard
          name="Radix UI — Dialog"
          ships="React web"
          :points="['no drag', 'native focus trap + inert']"
          steal="Use it as the accessibility substrate."
        />
        <SystemCard
          name="Ionic — ion-modal sheet"
          ships="Hybrid mobile"
          :points="['breakpoints[] + initialBreakpoint', 'canDismiss guard']"
          steal="Breakpoints as a simple detents API."
        />
      </div>
    </ASection>

    <ASection title="What a great sheet gets right">
      <Principle :n="1" title="Presentation & detents">
        Rest at discrete snap points, not one fixed height: hug · ½ · full
        plus a defaultSnap. Cap width (~640px) so it doesn&apos;t stretch on
        large viewports.
      </Principle>
      <Principle :n="2" title="Gesture physics — project, then snap">
        On release, project position forward by velocity (~0.3s of momentum)
        and snap to the nearest point; dismiss only when projected past the
        lowest. For a single-detent sheet this is simply: flick down →
        dismiss, else spring back.
      </Principle>
      <Principle :n="3" title="Scroll ↔ drag hand-off">
        The grabber always drags; the body drags only when scrolled to the top
        and moving down. Use overscroll-behavior: contain so it never leaks to
        the page.
      </Principle>
      <Principle :n="4" title="Focus, ARIA & Back">
        role=dialog + aria-modal, focus moves in on open and restores to the
        trigger on close, Escape dismisses, background goes inert. The Android
        Back gesture / button closes the sheet first (History API) rather than
        navigating away.
      </Principle>
      <Principle :n="5" title="Keyboard & viewport">
        Track visualViewport and keep the focused field above the keyboard;
        size in 100dvh and lock body scroll while open.
      </Principle>
      <Principle :n="6" title="Motion & reduced motion">
        iOS-style spring (cubic-bezier(.32,.72,0,1)); disable the transition
        while dragging so it tracks 1:1; drop to a fade under
        prefers-reduced-motion.
      </Principle>
      <Principle :n="7" title="Safe areas">
        Pad the bottom by env(safe-area-inset-bottom) so footers clear the
        home indicator, and respect the top inset at the full detent.
      </Principle>
      <Principle :n="8" title="Background & stacking">
        Scrim fades with drag progress; support a required (non-dismissible)
        mode — which is why Alert stays a centered dialog. Never stack a sheet
        on a sheet: only one is open at a time, and a surface that leads
        elsewhere swaps its content or opens a different surface type (dialog
        / menu).
      </Principle>
    </ASection>

    <ASection title="Second look — what to cut and sharpen">
      <OverlayNote>
        <b>Biggest miss:</b> don&apos;t rebuild the a11y substrate. XDS
        already ships <b>Dialog</b> (a native <code>&lt;dialog&gt;</code> with
        backdrop, focus-on-open, inert, Escape). The sheet should be the
        <b>mobile presentation of Dialog</b> with gestures on top — not a
        hand-rolled overlay.
      </OverlayNote>
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <Card>
          <Text type="label">De-scope</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Multi-detent snapping — our demos are single-detent; make
              medium/large opt-in.
            </Text>
            <Text type="supporting" color="secondary">
              · Background scaling + nested sheets — flourishes; skip.
            </Text>
            <Text type="supporting" color="secondary">
              · Greenfield focus trap — free from native dialog.
            </Text>
          </div>
        </Card>
        <Card>
          <Text type="label">Sharpen</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Split prototype-now vs eng-handoff scope.
            </Text>
            <Text type="supporting" color="secondary">
              · Treat tuning numbers as starting points, not measured.
            </Text>
            <Text type="supporting" color="secondary">
              · “hug” is intrinsic height, not a fraction — special-case it.
            </Text>
          </div>
        </Card>
      </div>
    </ASection>

    <ASection title="Recommended spec">
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
          <Text type="label">Gesture</Text>
          <SpecList
            :rows="[
              ['Release logic', 'project velocity → nearest'],
              ['Projection window', '~0.3s momentum'],
              [
                'Dismiss when',
                '1-detent: projected > 25%; multi: below lowest',
              ],
              ['Upward drag', 'clamped at rest (1-detent)'],
              ['Drag source', 'grabber · body@scrollTop0'],
              ['Settle', 'cubic-bezier(.32,.72,0,1) · 320ms'],
            ]"
          />
        </div>
        <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
          <Text type="label">Presentation</Text>
          <SpecList
            :rows="[
              ['Snap points', 'hug · ½ · full(92%)'],
              ['Initial snap', 'per usage (defaultSnap)'],
              ['Max width', '640px, centered'],
              ['Radius · height', '18px top · 100dvh'],
              ['Scrim', 'opacity tracks drag'],
              ['Bottom inset', 'env(safe-area-inset-bottom)'],
            ]"
          />
        </div>
      </div>
    </ASection>

    <ASection title="Build plan">
      <div :style="{display: 'flex', flexDirection: 'column', gap: '10px'}">
        <div :style="{display: 'flex', alignItems: 'center', gap: '10px'}">
          <Token label="Live in this prototype" size="sm" color="green" />
          <Text type="supporting" color="secondary">
            Velocity-projected dismissal · scroll ↔ drag hand-off · opt-in
            height-based detents · min-height peek · modal / non-modal ·
            Back-to-dismiss · safe-area inset
          </Text>
        </div>
        <Principle :n="3" title="Reuse Dialog substrate">
          Present as the mobile form of XDS Dialog (inherits focus / inert /
          Escape).
        </Principle>
        <Principle :n="4" title="Keyboard + safe area">
          visualViewport lift, env() insets, 100dvh.
        </Principle>
        <Principle :n="5" title="Motion polish">
          Reduced-motion fade, optional background scaling, nested sheets.
        </Principle>
      </div>
    </ASection>
  </div>
  <div v-else-if="id === 'drawer'" :style="{display: 'flex', flexDirection: 'column', gap: '28px'}">
    <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
      <Heading :level="3">Designing the drawer</Heading>
      <Text type="body" color="secondary">
        The interaction spec behind this prototype, distilled from the
        most-used side-drawer systems — Google Material 3, Android
        DrawerLayout, Apple iOS conventions, Vaul (shadcn), and Radix.
      </Text>
      <OverlayNote>
        A drawer is a <b>navigation surface with a gesture on both ends</b>:
        an edge-swipe to open and a swipe-to-dismiss to close, with the scrim
        tracking the drag. The harder product question is <b>when</b> to use
        one — on mobile a drawer hides navigation behind a gesture, so
        it&apos;s for secondary or contextual content, not primary
        destinations (that&apos;s a tab bar&apos;s job).
      </OverlayNote>
    </div>

    <ASection title="What we shipped in this prototype">
      <OverlayNote>
        The decisions below are what this prototype actually implements — a
        record of where we landed, not just the aspiration. Anything not yet
        built is called out as an eng-handoff item.
      </OverlayNote>
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <Card>
          <Text type="label">Built &amp; interactive</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Close (×) follows the Material split: the start-side nav
              drawer omits it (paired with the menu button; swipe / scrim-tap
              / Back dismiss), while the end-side contextual side sheet
              includes it. All dismiss paths still work on both.
            </Text>
            <Text type="supporting" color="secondary">
              · Swipe-to-dismiss: drag the panel toward its edge; on release
              we velocity-project (~0.3s momentum) and dismiss past ~40% of
              the width, else spring back.
            </Text>
            <Text type="supporting" color="secondary">
              · Edge-swipe-to-open: an edge grip on the start side opens the
              drawer on an inward swipe (the prototype stand-in for a full
              edge-drag hand-off).
            </Text>
            <Text type="supporting" color="secondary">
              · Scrim opacity tracks the drag — fully dim at rest, transparent
              as the panel slides off.
            </Text>
            <Text type="supporting" color="secondary">
              · Single-axis gesture: only horizontal moves drag the panel;
              vertical moves fall through to native content scroll
              (touch-action: pan-y + axis detection).
            </Text>
            <Text type="supporting" color="secondary">
              · Start side for navigation, end side for contextual panels
              (filters). One drawer at a time — opening one closes the other;
              never a drawer on a drawer.
            </Text>
            <Text type="supporting" color="secondary">
              · Back-to-dismiss: Android / browser Back closes the drawer
              first via the History API.
            </Text>
            <Text type="supporting" color="secondary">
              · Width capped (≤320px, max 85%) with a trailing gap so it reads
              as a temporary overlay, not a new screen.
            </Text>
            <Text type="supporting" color="secondary">
              · Safe-area top + bottom insets so nav rows clear the status bar
              and home indicator.
            </Text>
          </div>
        </Card>
        <Card>
          <Text type="label">Deferred to eng handoff</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Reuse XDS <b>Dialog</b> as the a11y substrate (focus trap ·
              inert · Escape) instead of this hand-rolled role=dialog overlay.
            </Text>
            <Text type="supporting" color="secondary">
              · Responsive <b>modal ↔ standard</b>: the tablet frame
              demonstrates the standard/permanent drawer (no scrim, content
              reflows, menu toggle <b>collapses</b> rather than a modal
              close). The automatic breakpoint switch between the two is the
              handoff.
            </Text>
            <Text type="supporting" color="secondary">
              · Production edge-drag hand-off — the panel follows the finger
              from x=0 rather than opening then animating.
            </Text>
            <Text type="supporting" color="secondary">
              · Side (leading/trailing) safe-area inset for the notch in
              landscape; prefers-reduced-motion fade.
            </Text>
          </div>
        </Card>
      </div>
    </ASection>

    <ASection title="How the most-used systems behave">
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <SystemCard
          name="Google — Material 3"
          ships="Android / Compose"
          :points="[
            'menu icon + edge swipe to open',
            'swipe / scrim tap / Back to close',
          ]"
          steal="Same component switches modal ↔ standard by breakpoint."
        />
        <SystemCard
          name="Android — DrawerLayout"
          ships="View system"
          :points="[
            'left-edge drag follows the finger in',
            'scrim opacity tracks drag',
          ]"
          steal="Edge-drag to open + scrim tied to drag progress."
        />
        <SystemCard
          name="Apple — iOS conventions"
          ships="HIG · no system drawer"
          :points="[
            'apps roll their own side menu',
            'prefers tab bars for primary nav',
          ]"
          steal="Use a tab bar for primary nav; drawers are secondary."
        />
        <SystemCard
          name="Vaul"
          ships="React · shadcn Drawer"
          :points="['direction prop — any edge', 'velocity + momentum drag']"
          steal="One directional gesture model for every edge."
        />
        <SystemCard
          name="Radix UI — Dialog"
          ships="React web"
          :points="['no drag', 'native focus trap + inert']"
          steal="Use it as the accessibility substrate."
        />
      </div>
    </ASection>

    <ASection title="What a great drawer gets right">
      <Principle :n="1" title="Presentation & placement">
        A full-height panel over a scrim that doesn&apos;t push page content
        on mobile. Start edge = navigation; end edge = contextual panels. Cap
        the width (~320px) and leave a trailing gap so it reads as a temporary
        overlay.
      </Principle>
      <Principle :n="2" title="Gesture on both ends">
        Edge-swipe to open (Android tracks the finger in); swipe the panel
        back toward its edge to close, projecting by velocity and dismissing
        past a threshold, else spring back. Single-axis, so there&apos;s no
        scroll↔drag fight — detect the axis and leave vertical moves to native
        scroll.
      </Principle>
      <Principle :n="3" title="Modal vs standard — responsive">
        The same drawer is modal on a phone (scrim, swipe-dismiss) and
        standard/permanent on a wide screen (no scrim, content reflows beside
        it). Drive it off a breakpoint, not a separate component. Our mobile
        prototype is modal-only.
      </Principle>
      <Principle :n="4" title="Focus, ARIA & Back">
        Modal drawer: role=dialog + aria-modal, focus moves in on open and
        restores to the trigger on close, Escape / scrim-tap close, background
        goes inert. Android Back closes the drawer first. A standard drawer is
        part of the page, not a dialog.
      </Principle>
      <Principle :n="5" title="Safe areas (all four edges)">
        Pad the top for the status bar, the bottom for the home indicator, and
        the leading/trailing side for the notch in landscape
        (env(safe-area-inset-*)).
      </Principle>
      <Principle :n="6" title="When NOT to use a drawer">
        A drawer hides navigation behind a gesture, costing discoverability.
        Reach for one for secondary / less-frequent destinations or an
        end-side contextual panel; keep the app&apos;s primary sections in a
        tab bar.
      </Principle>
      <Principle :n="7" title="Motion & reduced motion">
        Slide on the same spring as the sheet (cubic-bezier(.32,.72,0,1));
        disable the transition during an active drag so it tracks 1:1; drop to
        a fade under prefers-reduced-motion.
      </Principle>
      <Principle :n="8" title="Background & stacking">
        Scrim opacity tracks the drag so it reads as connected to the gesture.
        Never stack a drawer over a drawer, and don&apos;t combine a drawer
        and a sheet at once — one temporary surface at a time.
      </Principle>
    </ASection>

    <ASection title="Second look — what to cut and sharpen">
      <OverlayNote>
        <b>Biggest miss:</b> same lesson as the sheet — the modal drawer is
        the <b>edge presentation of XDS Dialog</b> (native
        <code>&lt;dialog&gt;</code> with backdrop, focus-on-open, inert,
        Escape). Add the slide + drag on top; don&apos;t hand-roll the overlay
        again.
      </OverlayNote>
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <Card>
          <Text type="label">De-scope (for the prototype)</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Standard / permanent drawer — a wide-screen concern; keep as a
              documented responsive handoff.
            </Text>
            <Text type="supporting" color="secondary">
              · Push / reflow content — that&apos;s standard-drawer behavior;
              on mobile the drawer overlays.
            </Text>
            <Text type="supporting" color="secondary">
              · Focus trap / inert — free from the native dialog; don&apos;t
              reimplement.
            </Text>
          </div>
        </Card>
        <Card>
          <Text type="label">Sharpen</Text>
          <div
            :style="{
              marginTop: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }">
            <Text type="supporting" color="secondary">
              · Edge-swipe-to-open is faked — production hands the edge drag
              straight into the open translation.
            </Text>
            <Text type="supporting" color="secondary">
              · The 40%-width dismiss threshold and projection window are
              feel-tuning starting points, not measured.
            </Text>
            <Text type="supporting" color="secondary">
              · Lead with the “when” — the biggest risk is teams putting
              primary nav in a drawer.
            </Text>
          </div>
        </Card>
      </div>
    </ASection>

    <ASection title="Recommended spec">
      <div
        :style="{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '12px',
        }">
        <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
          <Text type="label">Gesture</Text>
          <SpecList
            :rows="[
              ['Open', 'menu tap · edge swipe-in'],
              ['Close release', 'project velocity → dismiss / spring'],
              ['Projection window', '~0.3s momentum'],
              ['Dismiss threshold', 'projected > 40% width'],
              ['Drag axis', 'horizontal · vertical → scroll'],
              ['Settle', 'cubic-bezier(.32,.72,0,1) · 300ms'],
            ]"
          />
        </div>
        <div :style="{display: 'flex', flexDirection: 'column', gap: '8px'}">
          <Text type="label">Presentation</Text>
          <SpecList
            :rows="[
              ['Width', '≤320px · max 85%, trailing gap'],
              ['Sides', 'start (nav) · end (contextual)'],
              ['Modality', 'modal (mobile) · standard (wide)'],
              ['Scrim', 'opacity tracks drag'],
              ['Insets', 'top · bottom · side (env)'],
              ['Back', 'closes drawer first (History API)'],
            ]"
          />
        </div>
      </div>
    </ASection>

    <ASection title="Build plan">
      <div :style="{display: 'flex', flexDirection: 'column', gap: '10px'}">
        <div :style="{display: 'flex', alignItems: 'center', gap: '10px'}">
          <Token label="Live in this prototype" size="sm" color="green" />
          <Text type="supporting" color="secondary">
            Swipe-to-dismiss + velocity · edge-swipe-to-open · scrim tracks
            drag · start / end sides · Back-to-dismiss · width cap · safe-area
            insets
          </Text>
        </div>
        <Principle :n="3" title="Reuse Dialog substrate">
          Present the modal drawer as the edge form of XDS Dialog (inherits
          focus / inert / Escape).
        </Principle>
        <Principle :n="4" title="Responsive + safe area">
          Modal ↔ standard breakpoint switch; env() insets including the side
          notch.
        </Principle>
        <Principle :n="5" title="Motion polish">
          Reduced-motion fade; production edge-drag hand-off from x=0.
        </Principle>
      </div>
    </ASection>
  </div>
</template>
