import type { Component } from 'vue'

export const templateDemoFiles: Readonly<Record<string, string>> = {
  'wizard-template': './WizardTemplateDemo.vue',
  'gallery-template': './GalleryTemplateDemo.vue',
  'auth-template': './AuthTemplateDemo.vue',
  'comparison-template': './ComparisonTemplateDemo.vue',
  'settings-template': './SettingsTemplateDemo.vue',
  'store-showcase-template': './StoreShowcaseTemplateDemo.vue',
  'operations-template': './OperationsTemplateDemo.vue',
  'product-detail-template': './ProductDetailTemplateDemo.vue',
  'course-detail-template': './CourseDetailTemplateDemo.vue',
  'payment-form-template': './PaymentFormTemplate.vue',
  'offering-template': './OfferingTemplateDemo.vue',
  'table-filter-template': './TableFilterTemplateDemo.vue',
  'table-template': './TableTemplateDemo.vue',
  'reference-template': './ReferenceTemplateDemo.vue',
  'workspace-template': './WorkspaceTemplateDemo.vue',
  'checkout-wizard-template': './CheckoutWizardTemplate.vue',
  'contact-template': './ContactTemplateDemo.vue',
  'library-template': './LibraryTemplateDemo.vue',
  'communication-template': './CommunicationTemplateDemo.vue',
  'records-template': './RecordsTemplateDemo.vue',
}

const modules = import.meta.glob<{ default: Component }>('./*Template*.vue')
export const templateDemos = Object.fromEntries(
  Object.entries(templateDemoFiles).map(([key, file]) => [key, modules[file]]),
)
