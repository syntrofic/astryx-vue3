// Copyright (c) Meta Platforms, Inc. and affiliates.
// InternationalizationProvider 的 parity fixtures（docs/02 §7）。
//
// Provider 是**非视觉上下文边界**：React 版与 Vue 版都只渲染 children（无包裹元素），
// 所以 parity:dom 比较的是「插槽内容原样输出」。messages/overrides/dir/calendar
// 不产生 DOM，但都作为 props 列出，确保两侧对 props 的处理路径都会被渲染（不抛错）。

export const fixtures = [
  {
    name: 'en-default',
    props: {locale: 'en'},
    slots: {default: 'Provider content'},
  },
  {
    name: 'fr-FR-runtime-catalog',
    props: {
      locale: 'fr-FR',
      messages: {
        'fr-FR': {
          '@astryx.pagination.next': 'Aller à la page suivante',
          '@astryx.selector.placeholder': 'Sélectionner…',
        },
      },
    },
    slots: {default: 'Contenu du fournisseur'},
  },
  {
    name: 'pt-BR-rich-catalog',
    props: {
      locale: 'pt-BR',
      messages: {
        'pt-BR': {
          '@astryx.pagination.next': {defaultMessage: 'Ir para a próxima página'},
        },
      },
    },
    slots: {default: 'Conteúdo'},
  },
  {
    name: 'overrides-en',
    props: {
      locale: 'en',
      overrides: {en: {'@astryx.selector.placeholder': 'Choose…'}},
    },
    slots: {default: 'Provider content'},
  },
  {
    name: 'rtl-dir-override',
    props: {locale: 'ar-SA', dir: 'rtl'},
    slots: {default: 'محتوى'},
  },
  {
    name: 'calendar-persian',
    props: {locale: 'fa-IR', calendar: 'persian'},
    slots: {default: 'Provider content'},
  },
] as const;
