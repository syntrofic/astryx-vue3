<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { defineComponent, h, ref } from 'vue'
import { SCard, SLink, SLinkProvider, SStack, SText, STooltip, useLinkComponent, useLinkify, useToast } from '../../../src'

defineProps<{ example: string }>()
const route = ref('/')
const toast = useToast()
const RouterLink = defineComponent({
  inheritAttrs: false,
  props: { href: String },
  setup(props, { attrs, slots }) {
    return () => h('a', { ...attrs, href: props.href, onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !props.href) return
      event.preventDefault()
      route.value = props.href
      if (props.href === '/dashboard') toast({ body: 'Demo: your router would navigate to /dashboard here' })
    } }, slots.default?.())
  },
})
const ArticleCard = defineComponent({
  props: { title: String, href: String, description: String, linkAs: String },
  setup(props) {
    const Link = useLinkComponent(() => props.linkAs)
    return () => h(SCard, { padding: 12 }, () => h(SStack, { direction: 'vertical', gap: 4 }, () => [
      h(SText, { type: 'body', weight: 'bold' }, () => h(Link, { href: props.href }, () => props.title)),
      h(SText, { type: 'supporting', color: 'secondary' }, () => props.description),
    ]))
  },
})
const comments = [
  'See https://example.com/spec or email support@example.com.',
  'Fixed by #123, tracking the regression in #456.',
  'No links here, just a plain note.',
]
const Comment = defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    const parts = useLinkify(() => props.text, { patterns: [{ pattern: /#(\d+)/g, href: match => 'https://example.com/issues/' + match[1] }] })
    return () => h(SText, { type: 'body', color: 'secondary' }, () => parts.value.map(part =>
      part.href ? h(SLink, { href: part.href }, () => part.text) : part.text))
  },
})
const tooltips = [
  { label: 'Settings', text: 'Configure your account settings' },
  { label: 'Profile', text: 'View and edit your profile' },
  { label: 'Help', text: 'Get help and support' },
]
</script>

<template>
  <SStack v-if="example === 'LinkExternalLinks'" direction="vertical" :gap="8" align="start">
    <SLink href="https://github.com" external-indicator standalone>GitHub</SLink>
    <SLink href="https://developer.mozilla.org" external-indicator standalone>MDN Web Docs</SLink>
    <SLink href="https://react.dev" external-indicator standalone underline>React Documentation</SLink>
  </SStack>
  <SStack v-else-if="example === 'LinksWithTooltips'" direction="horizontal" :gap="16" align="center">
    <STooltip v-for="link in tooltips" :key="link.label" :text="link.text">
      <template #trigger><SLink href="#" :color="link.label === 'Help' ? 'secondary' : undefined" standalone>{{ link.label }}</SLink></template>
    </STooltip>
  </SStack>
  <SStack v-else-if="example === 'useLinkComponentHookUsage'" direction="vertical" :gap="12">
    <SText type="body">Router location: {{ route }}</SText>
    <SLinkProvider :component="RouterLink">
      <ArticleCard title="Getting started" href="/articles/getting-started" description="LinkProvider: the router's link, no page load" />
      <ArticleCard title="Style guide (PDF)" href="#style-guide" description='as="a": a native anchor, even inside the provider' link-as="a" />
    </SLinkProvider>
    <ArticleCard title="Release notes" href="#release-notes" description="Outside the provider: the app's LinkProvider, or a native anchor" />
  </SStack>
  <SStack v-else-if="example === 'useLinkifyHookUsage'" width="100%" :max-width="360" direction="vertical" :gap="12">
    <Comment v-for="comment in comments" :key="comment" :text="comment" />
  </SStack>
  <SLinkProvider v-else :component="RouterLink">
    <SLink href="/dashboard" standalone>Go to dashboard</SLink>
  </SLinkProvider>
</template>
