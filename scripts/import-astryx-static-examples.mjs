// Copyright (c) Meta Platforms, Inc. (MIT) for the imported example content.
// Projects declarative JSX and simple controlled inputs into Vue templates.
// Examples with other state transitions or unsupported props need explicit ports.
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import ts from 'typescript'

const upstream = process.argv[2]
if (!upstream) throw new Error('Pass the pinned Astryx checkout.')
const catalog = JSON.parse(await readFile(new URL('../catalog/astryx-examples.json', import.meta.url), 'utf8'))
const target = new URL('../site/astryx/generated/', import.meta.url)
const input = join(upstream, 'packages/cli/assets/templates/blocks/components')
const imageDirectory = join(upstream, 'apps/docsite/public/template-assets')
const imageNames = new Set(await readdir(imageDirectory))
const imageTarget = new URL('../site/public/astryx-assets/', import.meta.url)
const spacing = value => typeof value === 'number' && (Number.isInteger(value) && value >= 0 && value <= 12 || value === 0.5 || value === 1.5)
  ? 'var(--sy-astryx-spacing-' + String(value).replace('.', '-') + ')' : value
const danger = value => value === 'error' ? 'danger' : value
const identity = value => value
const baseProps = { id: identity, style: styleValue, tabIndex: identity }
const layout = { width: identity, height: identity, maxWidth: identity, minHeight: identity }
const padding = { padding: spacing, paddingInline: spacing, paddingBlock: spacing,
  paddingInlineStart: spacing, paddingInlineEnd: spacing, paddingBlockStart: spacing, paddingBlockEnd: spacing }
const stack = { ...layout, ...padding, direction: identity, gap: spacing, hAlign: identity, vAlign: identity, align: identity, wrap: identity }
const region = { ...padding, width: identity, height: identity, label: identity, role: identity, hasDivider: identity, isScrollable: ['scrollable', identity] }
const typography = { type: identity, size: identity, color: identity, weight: identity, align: identity,
  maxLines: identity, wordBreak: identity, textWrap: identity, display: identity, hasCapsize: ['capsize', identity],
  hasStrikethrough: ['strikethrough', identity], hasTabularNumbers: ['tabularNumbers', identity] }
const choice = { label: identity, description: identity, size: identity, labelPosition: identity, labelSpacing: identity,
  isDisabled: ['disabled', identity], isRequired: ['required', identity], status: identity }
const choiceGroup = { label: identity, description: identity, hasDividers: ['dividers', identity], orientation: identity,
  isRequired: ['required', identity], isLabelHidden: ['hideLabel', identity], status: identity }
const model = ['value', 'onChange']
const dimensions = { label: identity, min: identity, max: identity, size: identity }
const button = { label: identity, variant: identity, size: identity, elevation: identity,
  isDisabled: ['disabled', identity], isLoading: ['loading', identity], isIconOnly: ['iconOnly', identity],
  tooltip: identity, width: identity, href: safeLink, target: identity, rel: identity }
const side = value => ({ above: 'top', below: 'bottom', left: 'left', right: 'right' })[value] ?? reject()
const overlay = { placement: ['side', side], align: identity }
const openModel = ['isOpen', 'onOpenChange', 'open']
const menu = { label: identity, items: identity, presentation: identity }
const menuItem = { label: identity, description: identity, isDisabled: ['disabled', identity],
  variant: ['tone', value => value === 'destructive' ? 'danger' : listed(value, ['neutral', 'danger'])] }
const components = {
  Stack: { tag: 'SStack', props: stack },
  HStack: { tag: 'SStack', props: stack, defaults: { direction: 'horizontal' } },
  VStack: { tag: 'SStack', props: stack, defaults: { direction: 'vertical' } },
  Center: { tag: 'SCenter', props: { ...layout, axis: ['mode', identity], isInline: ['inline', identity] } },
  Badge: { tag: 'SBadge', props: { label: identity, variant: ['tone', danger] } },
  Blockquote: { tag: 'SBlockquote', props: { cite: ['attribution', identity] } },
  Card: { tag: 'SCard', props: { ...layout, padding: spacing, elevation: identity,
    variant: value => listed(value, ['default', 'transparent', 'muted', 'blue', 'cyan', 'gray', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow', 'info', 'success', 'warning', 'error']) } },
  Code: { tag: 'SCode', props: {} },
  Heading: { tag: 'SHeading', props: { ...typography, level: identity, accessibilityLevel: identity } },
  Text: { tag: 'SText', props: typography },
  Avatar: { tag: 'SAvatar', click: true, slots: { status: 'status' },
    props: { name: identity, src: avatarImage, fallbackSrc: avatarImage, alt: identity, size: identity, shape: identity,
      tooltip: identity, href: safeLink, target: identity, rel: identity } },
  AspectRatio: { tag: 'SAspectRatio', props: { ratio: identity, shape: value => listed(value, ['rectangle', 'ellipse']), fit: identity } },
  Divider: { tag: 'SSeparator', props: { orientation: identity, isFullBleed: ['fullBleed', identity], label: value => typeof value === 'string' ? value : reject(),
    variant: ['tone', value => listed(value, ['subtle', 'strong'])] } },
  Icon: { tag: 'SIcon', props: { icon: ['name', identity], name: identity, size: identity, color: identity, label: identity } },
  Button: { tag: 'SButton', props: button, icons: ['icon'], click: true },
  ButtonGroup: { tag: 'SButtonGroup', props: { label: identity, elevation: identity, size: identity,
    orientation: identity, isDisabled: ['disabled', identity] } },
  IconButton: { tag: 'SButton', props: button, defaults: { iconOnly: true }, icons: ['icon'], click: true },
  ToggleButton: { tag: 'SToggleButton', props: { label: identity, pressedLabel: identity, size: identity, elevation: identity, value: identity,
    isDisabled: ['disabled', identity], isLoading: ['loading', identity], isIconOnly: ['iconOnly', identity] },
  icons: ['icon', 'pressedIcon'], model: ['isPressed', 'onPressedChange'] },
  ToggleButtonGroup: { tag: 'SToggleButtonGroup', model, props: { label: identity, orientation: identity,
    type: ['multiple', value => listed(value, ['single', 'multiple']) === 'multiple'] } },
  AvatarStatusDot: { tag: 'SAvatarStatusDot', props: { variant: identity, label: identity } },
  CheckboxInput: { tag: 'SCheckbox', model, props: { ...choice, isIndeterminate: ['indeterminate', identity] } },
  CheckboxList: { tag: 'SCheckboxGroup', model, props: choiceGroup },
  CheckboxListItem: { tag: 'SCheckbox', model: ['isChecked', 'onCheck'], slots: { endContent: 'end' },
    props: { ...choice, value: identity } },
  RadioList: { tag: 'SRadioGroup', model, props: choiceGroup },
  RadioListItem: { tag: 'SRadio', props: { ...choice, value: identity }, slots: { endContent: 'end' } },
  Switch: { tag: 'SSwitch', model, props: choice },
  TextArea: { tag: 'STextArea', model, props: { ...choice, placeholder: identity, maxLength: identity, rows: identity,
    isLoading: ['loading', identity], isOptional: ['optional', identity], isReadOnly: ['readonly', identity],
    labelTooltip: identity, statusVariant: identity, autoGrow: identity }, iconSlots: { startIcon: 'start' } },
  ProgressBar: { tag: 'SProgressBar', defaults: { showValue: false }, props: { ...dimensions, value: identity,
    max: identity, min: identity, label: identity, variant: ['tone', danger],
    isIndeterminate: ['indeterminate', identity], hasValueLabel: ['showValue', identity] } },
  Thumbnail: { tag: 'SThumbnail', remove: true, props: { src: imageSource, alt: identity, label: identity, fit: identity,
    isDisabled: ['disabled', identity], isLoading: ['loading', identity], showRemoveOn: identity, showLabel: identity } },
  Popover: { tag: 'SPopover', model: openModel, trigger: true, slots: { content: 'default' },
    props: { ...overlay, label: identity, width: identity, hasAutoFocus: ['autofocus', identity] } },
  HoverCard: { tag: 'SHoverCard', model: openModel, trigger: true, slots: { content: 'default' },
    defaults: { label: 'Preview' }, props: { ...overlay, label: identity, openDelay: identity, closeDelay: identity } },
  Tooltip: { tag: 'STooltip', model: openModel, trigger: true, slots: { content: 'default' },
    props: { ...overlay, delay: identity, isDisabled: ['disabled', identity] } },
  Collapsible: { tag: 'SDisclosure', model: openModel, slots: { trigger: 'title' },
    props: { title: identity, value: identity, isDisabled: ['disabled', identity], defaultOpen: identity } },
  Layout: { tag: 'SLayout', props: { ...padding, width: identity, height: identity, contentWidth: identity,
    startWidth: identity, endWidth: identity, label: identity, defaultHasDividers: identity },
    slots: { header: 'header', content: 'content', footer: 'footer', start: 'start', end: 'end' } },
  LayoutContent: { tag: 'SLayoutContent', props: region },
  LayoutFooter: { tag: 'SLayoutFooter', props: region },
  LayoutHeader: { tag: 'SLayoutHeader', props: region },
  LayoutPanel: { tag: 'SLayoutPanel', props: region },
  Banner: { tag: 'SBanner', props: { status: ['tone', danger], title: identity, description: identity,
    elevation: identity, variant: identity, container: ['variant', value => listed(value, ['card', 'section'])],
    collapsible: ['expanded', value => typeof value?.defaultIsOpen === 'boolean' ? value.defaultIsOpen : reject()],
    isDismissable: ['dismissible', identity] },
  slots: { actions: 'actions', endContent: 'actions', content: 'default' } },
  CollapsibleGroup: { tag: 'SDisclosureGroup', defaults: { label: 'Sections' }, props: {
    type: ['multiple', value => listed(value, ['single', 'multiple']) === 'multiple'], defaultValue: identity,
    density: identity, hasDividers: ['dividers', identity],
  } },
  Grid: { tag: 'SGrid', props: { ...layout, columns: gridColumns, gap: spacing, rowGap: spacing, columnGap: spacing } },
  GridSpan: { tag: 'SGridSpan', props: { as: identity, columns: identity, rows: identity } },
  StackItem: { tag: 'SStackItem', props: { as: identity, size: identity, alignSelf: identity, isScrollable: ['scrollable', identity] } },
  Kbd: { tag: 'SKbd', props: { keys: identity, label: identity, variant: identity } },
  StatusDot: { tag: 'SStatusDot', props: { variant: ['tone', danger], isPulsing: ['pulse', identity], label: identity, tooltip: identity },
    slots: { icon: 'default' } },
  Token: { tag: 'SChip', click: 'activate', clickProps: { clickable: true }, remove: true, icons: ['icon'], slots: { endContent: 'end' },
    props: { label: identity, color: ['tone', identity], isDisabled: ['disabled', identity] } },
  CodeBlock: { tag: 'SCodeBlock', props: { code: identity, language: identity, title: ['label', identity], maxHeight: identity,
    hasLineNumbers: ['lineNumbers', identity], hasCopyButton: ['copyable', identity],
    hasLanguageLabel: ['showLanguageLabel', identity], highlightLines: identity } },
  SyntaxTheme: { tag: 'SSyntaxTheme', props: { theme: value => value instanceof ImportedTheme ? value : reject() } },
  VisuallyHidden: { tag: 'SVisuallyHidden', props: { as: identity } },
  Breadcrumbs: { tag: 'SBreadcrumbs', props: { label: identity, variant: identity, separator: identity } },
  BreadcrumbItem: { tag: 'SBreadcrumbItem', click: 'activate', clickProps: { actionable: true },
    slots: { startIcon: 'icon' }, props: { label: identity, href: safeLink, isCurrent: ['current', identity] } },
  List: { tag: 'SList', props: { listStyle: identity, hasDividers: ['dividers', identity], label: identity, header: identity, density: identity } },
  ListItem: { tag: 'SListItem', click: 'activate', clickProps: { interactive: true }, slots: { startContent: 'start', endContent: 'end' },
    props: { label: identity, description: identity, isSelected: ['selected', identity], isDisabled: ['disabled', identity] } },
  Item: { tag: 'SItem', click: 'activate', clickProps: { interactive: true }, slots: { startContent: 'start', endContent: 'end' },
    props: { label: identity, description: identity, density: identity, descriptionLines: identity, isSelected: ['selected', identity],
      isHighlighted: ['highlighted', identity], isDisabled: ['disabled', identity] } },
  Markdown: { tag: 'SMarkdown', textProp: 'source',
    props: { density: identity, headingLevelStart: identity, sources: values => Object.fromEntries(
      Object.entries(values).map(([id, item]) => [id, citationSource(item)])) } },
  Citation: { tag: 'SChatSource', props: { source: citationSource, number: identity, variant: identity },
    normalize(props) {
      if (props.source?.icon) {
        const { icon, ...source } = props.source
        Object.assign(props, { icon, source })
      }
    } },
  MediaTheme: { tag: 'SMediaTheme', props: { mode: identity } },
  Overlay: { tag: 'SOverlay', slots: { content: 'overlay' }, props: { align: identity, position: identity, showOn: identity } },
  Toolbar: { tag: 'SToolbar', slots: { startContent: 'start', centerContent: 'center', endContent: 'end' },
    props: { label: identity, size: identity, variant: identity, dividers: identity } },
  ContextMenu: { tag: 'SContextMenu', trigger: true, menu: true, props: menu, defaults: { label: 'Actions' },
    slots: { menuContent: 'default' } },
  ContextMenuItem: { tag: 'SContextMenuItem', click: 'select', props: menuItem, icons: ['icon'] },
  DropdownMenu: { tag: 'SDropdown', menu: true, menuButton: true, props: { ...menu, button: identity, hasChevron: identity },
    defaults: { label: 'Actions' } },
  DropdownMenuItem: { tag: 'SMenuItem', click: 'select', props: menuItem, icons: ['icon'] },
  DropdownMenuGroup: { tag: 'SMenuSection', props: { title: ['label', identity] } },
  DropdownMenuDivider: { tag: 'SSeparator', defaults: { class: 'sy-menu__separator' }, props: {} },
  MoreMenu: { tag: 'SMoreMenu', menu: true, props: { ...menu, size: identity, variant: identity } },
  ScrollableArea: { tag: 'SScrollableArea', props: { ...layout, ...padding, axis: identity, label: identity,
    isFullBleed: ['fullBleed', identity], overscroll: identity, role: identity, stickyContainment: identity } },
  Table: { tag: 'STable', defaults: { label: 'Example table', striped: false }, props: {
    data: ['rows', identity], hasHover: ['highlightOnHover', identity], isStriped: ['striped', identity],
    columns: ['columns', tableColumns], idKey: ['rowKey', value => new TemplateExpression('row => row[' + JSON.stringify(value) + ']')],
  } },
  ClickableCard: { tag: 'SClickableCard', click: 'activate', defaults: { label: 'Open card' }, props: {
    ...layout, label: identity, elevation: identity, href: safeLink, isDisabled: ['disabled', identity],
  } },
  SelectableCard: { tag: 'SSelectableCard', model: ['isSelected', 'onChange'], defaults: { label: 'Select card' }, props: {
    ...layout, label: identity, elevation: identity, isDisabled: ['disabled', identity],
  } },
  Link: { tag: 'SLink', click: true, props: { href: safeLink, rel: identity, target: identity,
    isStandalone: ['standalone', identity], hasUnderline: ['underline', identity], isDisabled: ['disabled', identity],
    hasExternalIcon: ['externalIndicator', identity], color: identity },
  },
  Section: { tag: 'SSection', props: { ...layout, ...padding, title: identity, description: identity, variant: identity, dividers: identity } },
  Timestamp: { tag: 'STimestamp', props: { value: identity, timeZone: identity, timezoneID: identity, locale: identity,
    format: identity, color: identity, size: identity, type: identity, weight: identity, tooltip: identity,
    isTimezoneShown: ['showTimeZone', identity], tooltipEntries: identity } },
  Timer: { tag: 'STimer', props: { startTime: identity, format: identity, color: identity, size: identity, type: identity, weight: identity } },
  InfoTip: { tag: 'SInfoTip', slots: { content: 'default' }, props: { label: identity, size: identity } },
  Spinner: { tag: 'SSpinner', props: { size: identity, shade: identity }, slots: { label: 'default' } },
  Skeleton: { tag: 'SSkeleton', props: { width: identity, height: identity, radius: identity, index: identity } },
  EmptyState: { tag: 'SEmptyState', slots: { icon: 'media', actions: 'actions' },
    props: { title: identity, description: identity, size: identity, isCompact: ['size', value => value === true ? 'sm' : 'md'] } },
  MetadataList: { tag: 'SMetadataList', props: { title: identity, label: identity, orientation: identity,
    columns: identity, labelWidth: identity, maxNumOfItems: ['limit', identity] } },
  MetadataListItem: { tag: 'SMetadataListItem', props: { label: identity, value: identity }, icons: ['icon'] },
  AvatarGroupOverflow: { tag: 'SAvatarGroupOverflow', props: { count: identity, label: identity, size: identity } },
  Image: { tag: 'SImage', props: { src: imageSource, alt: identity, width: identity, height: identity, fit: identity, loading: identity } },
}
const dom = new Set(['a', 'br', 'code', 'div', 'em', 'hr', 'img', 'li', 'ol', 'p', 'section', 'small', 'span', 'strong', 'ul'])
const voidTags = new Set(['br', 'hr', 'img'])
const html = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const htmlText = value => html(value).replace(/&amp;((?:#(?:[0-9]+|x[0-9a-f]+)|[a-z][a-z0-9]+);)/gi, '&$1')
const safeName = /^[a-z][\w:-]*$/i
const syntaxNames = new Set(Object.keys(JSON.parse(await readFile(new URL('../src/styles/astryx/syntax-presets.json', import.meta.url), 'utf8'))))

class Unsupported extends Error {}
class StateValue { constructor(name) { this.name = name } }
class StateSetter { constructor(name) { this.name = name } }
class ToastCallback { constructor(name) { this.name = name } }
class TemplateExpression { constructor(code) { this.code = code } }
class ImportedTheme extends TemplateExpression {}
class MenuAction { constructor(code) { this.code = code } }
const embeddedIcon = Symbol('Imported Astryx Icon')
class ColumnWidth { constructor(kind, size) { Object.assign(this, { kind, size }) } }
function reject() { throw new Unsupported() }
function listed(value, options) { return options.includes(value) ? value : reject() }
function safeLink(value) { return typeof value === 'string' && /^(?:https:\/\/|#|\/(?![\/\\]))/.test(value) ? value : reject() }
function imageSource(value) {
  if (value === undefined || /^data:image\/(?:png|jpeg|webp);base64,[\w+/=]+$/.test(value)) return value
  const file = /^\/template-assets\/([\w.-]+\.(?:png|jpe?g|webp|avif))$/i.exec(value)?.[1]
  return file && imageNames.has(file) ? '/astryx-assets/' + file : reject()
}
function avatarImage(value) {
  if (/^\/template-assets\/does-not-exist-(?:primary|fallback)\.jpg$/.test(value)) return value.replace('/template-assets/', '/astryx-assets/')
  return imageSource(value)
}
function citationSource(value) {
  if (!value || Object.keys(value).some(key => !['title', 'url', 'icon', 'description', 'faviconUrl'].includes(key))) reject()
  const { url, ...source } = value
  return { ...source, ...(url !== undefined && { href: safeLink(url) }) }
}
function menuItems(value, prefix = 'action', handlers = []) {
  if (!Array.isArray(value)) reject()
  return value.map((entry, index) => {
    const id = prefix + '-' + index
    if (entry.type === 'divider') return { id, kind: 'separator' }
    if (entry.type === 'section') return { id, kind: 'section', label: entry.title, items: menuItems(entry.items, id, handlers) }
    if (Object.keys(entry).some(key => !['label', 'description', 'icon', 'variant', 'isDisabled', 'onClick'].includes(key))
        || typeof entry.label !== 'string' || entry.icon && typeof entry.icon !== 'string') reject()
    if (entry.onClick) {
      if (!(entry.onClick instanceof MenuAction)) reject()
      if (entry.onClick.code !== '() => {}') handlers.push('case ' + JSON.stringify(id) + ': ' + entry.onClick.code + '; break')
    }
    return { id, label: entry.label, description: entry.description, icon: entry.icon, disabled: entry.isDisabled,
      tone: entry.variant === 'destructive' ? 'danger' : undefined }
  })
}
function gridColumns(value) {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (!value || typeof value.minWidth !== 'number' || !Number.isFinite(value.minWidth)
      || !['fit', 'fill'].includes(value.repeat ?? 'fit') || Object.keys(value).some(key => key !== 'minWidth' && key !== 'repeat')) reject()
  return 'repeat(auto-' + (value.repeat ?? 'fit') + ', minmax(min(100%, ' + value.minWidth + 'px), 1fr))'
}

const dynamic = value => value instanceof StateValue || value instanceof TemplateExpression
const expression = value => value instanceof StateValue ? value.name
  : value instanceof TemplateExpression ? value.code : JSON.stringify(value) ?? 'undefined'

function tableColumns(columns) {
  if (!Array.isArray(columns) || !columns.length) reject()
  const fixed = columns.reduce((sum, column) => sum + (column.width?.kind === 'pixel' ? column.width.size : 0), 0)
  const weights = columns.reduce((sum, column) => sum + (column.width?.kind === 'proportional' ? column.width.size : 0), 0)
  const allowed = new Set(['key', 'header', 'width', 'isSortable', 'isRowHeader', 'align'])
  const definitions = columns.map(column => {
    if (Object.keys(column).some(key => !allowed.has(key)) || typeof column.key !== 'string' || typeof column.header !== 'string') reject()
    const { key, header, width } = column
    if (width && !(width instanceof ColumnWidth)) reject()
    const basis = width?.kind === 'pixel' ? width.size + 'px'
      : width ? `calc((100% - ${fixed}px) * ${width.size / weights})` : undefined
    return `{ key: ${JSON.stringify(key)}, label: ${JSON.stringify(header)}, value: row => row[${JSON.stringify(key)}]`
      + (basis ? `, width: ${JSON.stringify(basis)}` : '')
      + (column.isSortable ? ', sortable: true' : '') + (column.isRowHeader ? ', rowHeader: true' : '')
      + (column.align ? `, align: ${JSON.stringify(listed(column.align, ['start', 'end']))}` : '') + ' }'
  })
  return new TemplateExpression('[' + definitions.join(', ') + ']')
}

function styleValue(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject()
  const unitless = /^(?:aspect-ratio|flex(?:-grow|-shrink)?|font-weight|grid-(?:column|row)|line-height|opacity|order|scale|z-index)$/
  return Object.entries(value).map(([key, item]) => {
    if (!/^[-\w]+$/.test(key) || !['number', 'string'].includes(typeof item)) reject()
    if (typeof item === 'string' && /url\(|expression\(/i.test(item)) reject()
    const property = key.replace(/[A-Z]/g, char => '-' + char.toLowerCase())
    const content = typeof item === 'number' ? item + (unitless.test(property) || property.startsWith('--') ? '' : 'px')
      : item.replace(/var\(--([\w-]+)\)/g, 'var(--sy-astryx-$1)')
    return property + ': ' + content
  }).join('; ')
}

function arrayFrom(call, scope, project) {
  const [range, callback] = call.arguments
  if (call.arguments.length !== 2 || !ts.isArrowFunction(callback) || ts.isBlock(callback.body) || callback.parameters.length !== 2) reject()
  const { length } = literal(range, scope)
  const parameter = callback.parameters[1].name
  if (!ts.isIdentifier(parameter) || !Number.isInteger(length) || length < 0 || length > 120) reject()
  return Array.from({ length }, (_, index) => {
    const inside = new Map(scope)
    inside.set(parameter.text, index)
    return project(callback.body, inside)
  })
}

function clickHandler(node, environment) {
  if (ts.isArrowFunction(node) && !node.parameters.length && ts.isBlock(node.body) && !node.body.statements.length) return '() => {}'
  if (!ts.isArrowFunction(node) || node.parameters.length || !ts.isCallExpression(node.body) ||
      !ts.isIdentifier(node.body.expression) || node.body.arguments.length !== 1) reject()
  const fn = environment.get(node.body.expression.text)
  const args = literal(node.body.arguments[0], environment)
  if (fn instanceof StateSetter && (dynamic(args) || Array.isArray(args) || args === null || ['boolean', 'number', 'string', 'undefined'].includes(typeof args))) {
    return fn.name + ' = ' + expression(args)
  }
  if (fn instanceof ToastCallback && args && typeof args.body === 'string' && Object.keys(args).every(key => ['body', 'title', 'type'].includes(key))) {
    return fn.name + '(' + JSON.stringify(args) + ')'
  }
  return reject()
}

function literal(node, scope) {
  if (ts.isStringLiteralLike(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isArrowFunction(node)) return new MenuAction(clickHandler(node, scope))
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return literal(node.expression, scope)
  if (ts.isIdentifier(node)) return scope.has(node.text) ? scope.get(node.text) : node.text === 'undefined' ? undefined : reject()
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    const value = literal(node.operand, scope)
    return dynamic(value) ? new TemplateExpression('!(' + expression(value) + ')') : !value
  }
  if (ts.isConditionalExpression(node)) {
    const condition = literal(node.condition, scope)
    if (!dynamic(condition)) return literal(condition ? node.whenTrue : node.whenFalse, scope)
    const yes = literal(node.whenTrue, scope), no = literal(node.whenFalse, scope)
    return new TemplateExpression(expression(condition) + ' ? ' + expression(yes) + ' : ' + expression(no))
  }
  if (ts.isJsxSelfClosingElement(node) && ts.isIdentifier(node.tagName) && scope.get(node.tagName.text) === embeddedIcon) {
    const attrs = Object.fromEntries(node.attributes.properties.map(attr => {
      if (!ts.isJsxAttribute(attr) || !attr.initializer) reject()
      const value = ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer
      return [attr.name.getText(), literal(value, scope)]
    }))
    if (Object.keys(attrs).some(key => !['icon', 'size', 'color'].includes(key))
        || typeof attrs.icon !== 'string' || attrs.size && !['xsm', 'sm'].includes(attrs.size) || attrs.color && attrs.color !== 'inherit') reject()
    return attrs.icon
  }
  if (ts.isTemplateExpression(node)) {
    return node.head.text + node.templateSpans.map(span => {
      const value = literal(span.expression, scope)
      if (typeof value !== 'string' && typeof value !== 'number') reject()
      return String(value) + span.literal.text
    }).join('')
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(element => literal(element, scope))
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(node.properties.map(property => {
      if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name) && !ts.isStringLiteralLike(property.name)) reject()
      return [property.name.text, literal(property.initializer, scope)]
    }))
  }
  if (ts.isPropertyAccessExpression(node)) {
    const parent = literal(node.expression, scope)
    return parent && Object.hasOwn(parent, node.name.text) ? parent[node.name.text] : reject()
  }
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(node.operatorToken.kind)) {
    const left = literal(node.left, scope), right = literal(node.right, scope)
    const equal = node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken
    if (dynamic(left) || dynamic(right)) return new TemplateExpression(expression(left) + (equal ? ' === ' : ' !== ') + expression(right))
    return equal ? left === right : left !== right
  }
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.SlashToken, ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken, ts.SyntaxKind.AsteriskToken].includes(node.operatorToken.kind)) {
    const left = literal(node.left, scope), right = literal(node.right, scope)
    if (dynamic(left) || dynamic(right)) {
      return new TemplateExpression('(' + expression(left) + ' ' + node.operatorToken.getText() + ' ' + expression(right) + ')')
    }
    if (node.operatorToken.kind === ts.SyntaxKind.PlusToken && ['number', 'string'].includes(typeof left) && ['number', 'string'].includes(typeof right)) {
      return left + right
    }
    if (typeof left !== 'number' || typeof right !== 'number') reject()
    if (node.operatorToken.kind === ts.SyntaxKind.AsteriskToken) return left * right
    if (node.operatorToken.kind === ts.SyntaxKind.MinusToken) return left - right
    return right !== 0 ? left / right : reject()
  }
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const { expression, name } = node.expression
    if (name.text === 'from' && ts.isIdentifier(expression) && expression.text === 'Array') return arrayFrom(node, scope, literal)
    if (name.text === 'now' && ts.isIdentifier(expression) && expression.text === 'Date' && !node.arguments.length) {
      return new TemplateExpression('Date.now()')
    }
    const collection = literal(expression, scope)
    const args = node.arguments.map(argument => literal(argument, scope))
    if (Array.isArray(collection) && name.text === 'slice' && args.every(Number.isInteger)) return collection.slice(...args)
    if (Array.isArray(collection) && name.text === 'join' && args.length === 1 && typeof args[0] === 'string'
        && collection.every(item => ['number', 'string'].includes(typeof item))) return collection.join(args[0])
    reject()
  }
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ['pixel', 'proportional'].includes(scope.get(node.expression.text))
      && node.arguments.length === 1) {
    const size = literal(node.arguments[0], scope)
    return Number.isFinite(size) && size > 0 ? new ColumnWidth(scope.get(node.expression.text), size) : reject()
  }
  return reject()
}

function variables(statement, scope) {
  if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) reject()
  for (const declaration of statement.declarationList.declarations) {
    if (!ts.isIdentifier(declaration.name) || !declaration.initializer) reject()
    scope.set(declaration.name.text, literal(declaration.initializer, scope))
  }
}

function staticTemplate(file, name) {
  const source = ts.createSourceFile(name + '.tsx', file, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const imported = new Map()
  const used = new Set()
  const hooks = new Set()
  const states = new Map()
  const toasts = new Set()
  const scope = new Map()
  let returned

  function stateDeclaration(statement) {
    if (!ts.isVariableStatement(statement) || statement.declarationList.declarations.length !== 1) return false
    const [declaration] = statement.declarationList.declarations
    const call = declaration.initializer
    if (!call || !ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return false
    if (imported.get(call.expression.text) === 'useToast' && ts.isIdentifier(declaration.name) && !call.arguments.length) {
      toasts.add(declaration.name.text)
      scope.set(declaration.name.text, new ToastCallback(declaration.name.text))
      return true
    }
    if (!hooks.has(call.expression.text)) return false
    if (!ts.isArrayBindingPattern(declaration.name) || ![1, 2].includes(declaration.name.elements.length) || call.arguments.length > 1) reject()
    const [value, setter] = declaration.name.elements
    if (!declaration.name.elements.every(binding => ts.isBindingElement(binding) && ts.isIdentifier(binding.name)
        && !binding.initializer && !binding.dotDotDotToken)) reject()
    const initializer = call.arguments[0]
    const lazy = initializer && ts.isArrowFunction(initializer)
    if (lazy && (initializer.parameters.length || ts.isBlock(initializer.body))) reject()
    const initial = initializer ? literal(lazy ? initializer.body : initializer, scope) : undefined
    if (!setter && initial instanceof TemplateExpression) {
      states.set(value.name.text, initial)
      scope.set(value.name.text, new StateValue(value.name.text))
      return true
    }
    if (initial !== null && !['boolean', 'number', 'string', 'undefined'].includes(typeof initial)
      && !(Array.isArray(initial) && initial.every(item => typeof item === 'string'))) reject()
    states.set(value.name.text, initial)
    scope.set(value.name.text, new StateValue(value.name.text))
    if (setter) scope.set(setter.name.text, new StateSetter(value.name.text))
    return true
  }
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      if (statement.importClause?.isTypeOnly) continue
      const module = statement.moduleSpecifier.text
      const bindings = statement.importClause?.namedBindings
      if (!bindings || !ts.isNamedImports(bindings)) reject()
      if (module.startsWith('@astryxdesign/core')) {
        for (const item of bindings.elements) {
          const name = item.propertyName?.text ?? item.name.text
          imported.set(item.name.text, name)
          if (name === 'Icon') scope.set(item.name.text, embeddedIcon)
          if (module.endsWith('/Table') && ['pixel', 'proportional'].includes(name)) scope.set(item.name.text, name)
          if (module.endsWith('/theme/syntax') && syntaxNames.has(name)) {
            used.add(name)
            scope.set(item.name.text, new ImportedTheme(name))
          }
        }
      } else if (module === 'react') {
        for (const item of bindings.elements) {
          if ((item.propertyName?.text ?? item.name.text) !== 'useState') reject()
          hooks.add(item.name.text)
        }
      } else if (module === '@astryxdesign/template-icons' || module.startsWith('@astryxdesign/template-icons/')) {
        const packs = { '16/solid': '16-solid', '20/solid': '20-solid', '24/solid': '24-solid', lucide: 'lucide' }
        const suffix = module.slice('@astryxdesign/template-icons'.length + 1)
        const pack = suffix ? packs[suffix] ?? reject() : ''
        for (const item of bindings.elements) {
          const name = (item.propertyName?.text ?? item.name.text).replace(/Icon$/, '').replace(/(?<!^)[A-Z]/g, char => '-' + char).toLowerCase()
          scope.set(item.name.text, 'template:' + (pack ? pack + ':' : '') + name)
        }
      } else reject()
    } else if (ts.isVariableStatement(statement)) {
      variables(statement, scope)
    } else if (ts.isFunctionDeclaration(statement) && statement.body && !statement.parameters.length
        && statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) {
      for (const line of statement.body.statements) {
        if (ts.isReturnStatement(line) && line.expression) returned = line.expression
        else if (!stateDeclaration(line)) variables(line, scope)
      }
    } else if (!ts.isInterfaceDeclaration(statement) && !ts.isTypeAliasDeclaration(statement) &&
        (!ts.isExpressionStatement(statement) || !ts.isStringLiteralLike(statement.expression))) reject()
  }
  if (!returned) reject()

  function iconName(node, environment) {
    if (ts.isJsxSelfClosingElement(node) && imported.get(node.tagName.getText(source)) === 'Icon') {
      const attrs = Object.fromEntries(node.attributes.properties.map(attr => {
        if (!ts.isJsxAttribute(attr) || !attr.initializer) reject()
        const value = ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer
        return [attr.name.getText(source), literal(value, environment)]
      }))
      if (Object.keys(attrs).some(key => !['icon', 'size', 'color', 'name'].includes(key))) reject()
      if (attrs.color !== undefined && attrs.color !== 'inherit') reject()
      return attrs.icon ?? attrs.name ?? reject()
    }
    const value = literal(node, environment)
    return typeof value === 'string' ? value : reject()
  }

  function children(node, environment) {
    if (ts.isJsxText(node)) {
      const content = node.getFullText(source)
      if (!content.trim()) return content.includes('\n') ? [] : [content]
      return [htmlText(content.replace(/^\s*\n\s*|\s*\n\s*$/g, '').replace(/\s+/g, ' '))]
    }
    if (ts.isJsxExpression(node)) return node.expression ? children(node.expression, environment) : []
    if (ts.isParenthesizedExpression(node)) return children(node.expression, environment)
    if (ts.isJsxFragment(node)) return node.children.flatMap(child => children(child, environment))
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      const condition = literal(node.left, environment)
      if (!dynamic(condition)) return condition ? children(node.right, environment) : []
      const content = children(node.right, environment)
      return ['<template v-if="' + html(expression(condition)) + '">', ...content.map(line => '  ' + line), '</template>']
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
        node.expression.expression.getText(source) === 'Array' && node.expression.name.text === 'from') {
      return arrayFrom(node, environment, children).flat()
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'map') {
      const data = literal(node.expression.expression, environment)
      const [callback] = node.arguments
      if (!Array.isArray(data) || node.arguments.length !== 1 || !ts.isArrowFunction(callback) || ts.isBlock(callback.body)
          || ![1, 2].includes(callback.parameters.length)) reject()
      const pattern = callback.parameters[0].name
      const index = callback.parameters[1]?.name
      if (index && !ts.isIdentifier(index)) reject()
      return data.flatMap((item, i) => {
        const inside = new Map(environment)
        if (index) inside.set(index.text, i)
        if (ts.isIdentifier(pattern)) inside.set(pattern.text, item)
        else if (ts.isObjectBindingPattern(pattern)) {
          for (const field of pattern.elements) {
            if (!ts.isIdentifier(field.name) || field.initializer || field.dotDotDotToken || field.propertyName && !ts.isIdentifier(field.propertyName)) reject()
            inside.set(field.name.text, item[field.propertyName?.text ?? field.name.text])
          }
        } else reject()
        return children(callback.body, inside)
      })
    }
    if (!ts.isJsxElement(node) && !ts.isJsxSelfClosingElement(node)) {
      const value = literal(node, environment)
      if (dynamic(value)) return ['{{ ' + html(expression(value)) + ' }}']
      return typeof value === 'string' || typeof value === 'number' ? [html(value)] : value == null || typeof value === 'boolean' ? [] : reject()
    }

    const opening = ts.isJsxElement(node) ? node.openingElement : node
    const name = opening.tagName.getText(source)
    const component = components[imported.get(name)]
    if (!component && !dom.has(name)) reject()
    const tag = component?.tag ?? name
    const props = { ...component?.defaults }
    const available = { ...baseProps, ...component?.props }
    let modelValue, change, click, remove
    const slots = []
    if (component) used.add(tag)
    for (const attribute of opening.attributes.properties) {
      if (!ts.isJsxAttribute(attribute)) reject()
      const key = attribute.name.getText(source)
      if (tag === 'SSpinner' && key === 'label' && attribute.initializer && ts.isStringLiteral(attribute.initializer)) {
        props.label = attribute.initializer.text
        props.showLabel = true
        continue
      }
      if (component?.slots?.[key] && attribute.initializer) {
        const expression = ts.isJsxExpression(attribute.initializer) ? attribute.initializer.expression : attribute.initializer
        const slot = component.slots[key]
        slots.push(...renderSlot(slot, children(expression, environment)))
        continue
      }
      if (key === 'onClick' && component?.click && attribute.initializer && ts.isJsxExpression(attribute.initializer)) {
        click = clickHandler(attribute.initializer.expression, environment)
        Object.assign(props, component.clickProps)
        continue
      }
      if (key === 'onRemove' && component?.remove && attribute.initializer && ts.isJsxExpression(attribute.initializer)) {
        remove = clickHandler(attribute.initializer.expression, environment)
        props.removable = true
        continue
      }
      if (component?.icons?.includes(key) && attribute.initializer) {
        props[key] = iconName(ts.isJsxExpression(attribute.initializer) ? attribute.initializer.expression : attribute.initializer, environment)
        continue
      }
      if (component?.iconSlots?.[key] && attribute.initializer) {
        const value = ts.isJsxExpression(attribute.initializer) ? attribute.initializer.expression : attribute.initializer
        used.add('SIcon')
        slots.push(...renderSlot(component.iconSlots[key], ['<SIcon name="' + html(iconName(value, environment)) + '" size="sm" />']))
        continue
      }
      const value = !attribute.initializer ? true : ts.isJsxExpression(attribute.initializer)
        ? literal(attribute.initializer.expression, environment) : literal(attribute.initializer, environment)
      if (key === 'key') continue
      if (component?.model?.[0] === key) { modelValue = value; continue }
      if (component?.model?.[1] === key) { change = value; continue }
      const mapping = available[key]
      if (mapping) {
        const [prop, project] = Array.isArray(mapping) ? mapping : [key, mapping]
        if (value instanceof StateSetter) reject()
        props[prop] = project(value)
      } else if (/^aria-[\w-]+$/.test(key) || !component && ['alt', 'href', 'rel', 'role', 'target', 'title', 'width', 'height', 'src'].includes(key)) {
        if (key === 'href') safeLink(value)
        props[key] = key === 'src' ? imageSource(value) : value
      } else reject()
    }
    const binding = change !== undefined && modelValue instanceof StateValue && change instanceof StateSetter && modelValue.name === change.name
    const noopUpdate = change instanceof MenuAction && change.code === '() => {}'
    if (change !== undefined && !binding && !noopUpdate) reject()
    const modelName = component?.model?.[2]
    if (modelValue !== undefined && !binding) props[modelName ?? 'modelValue'] = modelValue
    if (component?.textProp && ts.isJsxElement(node)) {
      const text = node.children.filter(child => !ts.isJsxText(child) || child.getFullText(source).trim())
      if (text.length !== 1 || !ts.isJsxExpression(text[0]) || !text[0].expression) reject()
      const value = literal(text[0].expression, environment)
      if (typeof value !== 'string') reject()
      props[component.textProp] = value
    }
    component?.normalize?.(props)
    const actionHandlers = []
    if (component?.menu && props.items !== undefined) props.items = menuItems(props.items, 'action', actionHandlers)
    if (component?.menuButton && props.button) {
      const { label, icon, variant = 'secondary', size, isIconOnly } = props.button
      if (typeof label !== 'string' || icon !== undefined && typeof icon !== 'string'
          || Object.keys(props.button).some(key => !['label', 'icon', 'variant', 'size', 'isIconOnly'].includes(key))) reject()
      props.label = label
      used.add('SButton')
      const buttonProps = ' label="' + html(label) + '" variant="' + html(variant) + '"'
        + (size ? ' size="' + html(size) + '"' : '') + (icon ? ' icon="' + html(icon) + '"' : '') + (isIconOnly ? ' icon-only' : '')
      if (props.hasChevron === false) slots.push(...renderSlot('trigger', ['<SButton' + buttonProps + ' />']))
      else {
        used.add('SIcon')
        slots.push(...renderSlot('trigger', ['<SButton' + buttonProps + '>', '  <template #end><SIcon name="chevronDown" size="sm" /></template>', '</SButton>']))
      }
      delete props.button
      delete props.hasChevron
    }
    const attrs = Object.entries(props).map(([key, value]) => {
      if (!safeName.test(key)) reject()
      const name = key.replace(/[A-Z]/g, char => '-' + char.toLowerCase())
      if (value instanceof StateValue) return ` :${name}="${value.name}"`
      if (value instanceof TemplateExpression) return ` :${name}="${html(value.code)}"`
      return typeof value === 'string' && !/[\r\n]/.test(value) ? ` ${name}="${html(value)}"` : ` :${name}="${html(JSON.stringify(value))}"`
    }).join('') + (binding ? ` v-model${modelName ? ':' + modelName : ''}="${modelValue.name}"` : '')
      + (click ? ` @${typeof component.click === 'string' ? component.click : 'click'}="${html(click)}"` : '')
      + (remove ? ` @remove="${html(remove)}"` : '')
      + (noopUpdate ? ' @update:' + (modelName ?? 'modelValue') + '="() => {}"' : '')
      + (actionHandlers.length ? ' @action="' + html('id => { switch (id) { ' + actionHandlers.join('; ') + ' } }') + '"' : '')
    if (voidTags.has(tag)) return [`<${tag}${attrs}>`]
    const nested = ts.isJsxElement(node) && !component?.textProp ? node.children.flatMap(child => children(child, environment)) : []
    const body = [...(component?.trigger && nested.length ? renderSlot('trigger', nested) : nested), ...slots]
    if (!body.length) return [`<${tag}${attrs} />`]
    if (body.every(line => !line.startsWith('<')) || ['SCode', 'SText', 'SHeading', 'p', 'span'].includes(tag)) {
      return [`<${tag}${attrs}>${body.join('')}</${tag}>`]
    }
    return [`<${tag}${attrs}>`, ...body.map(line => '  ' + line), `</${tag}>`]
  }

  function renderSlot(name, content) {
    return [`<template #${name}>`, ...content.map(line => '  ' + line), '</template>']
  }

  const template = children(returned, scope)
  if (!template.length || !used.size) reject()
  const setup = [...states].map(([name, value]) => `const ${name} = ref(${expression(value)})`)
  setup.push(...[...toasts].map(name => `const ${name} = useToast()`))
  if (toasts.size) used.add('useToast')
  return `<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
${states.size ? "import { ref } from 'vue'\n" : ''}import { ${[...used].sort().join(', ')} } from '../../../src'
${setup.length ? '\n' + setup.join('\n') + '\n' : ''}
</script>

<template>
${template.map(line => '  ' + line).join('\n')}
</template>
`
}

await mkdir(target, { recursive: true })
const generated = {}
const assets = new Set()
for (const [component, examples] of Object.entries(catalog.groups)) {
  if (['Button', 'TextInput', 'Dialog'].includes(component)) continue
  for (const name of examples) {
    let file
    try { file = await readFile(join(input, component, name + '.tsx'), 'utf8') }
    catch (error) { if (error.code === 'ENOENT') continue; throw error }
    let template
    try { template = staticTemplate(file, name) }
    catch (error) {
      if (!(error instanceof Unsupported)) throw error
      if (process.argv.includes('--report-unported')) {
        const location = error.stack?.split('\n')[2]?.match(/([^/]+):(\d+):(\d+)\)?$/)?.slice(-2).join(':')
        console.log(component + '/' + name + (location ? ' in importer line ' + location : ''))
      }
      continue
    }
    const id = component + '-' + name
    await writeFile(new URL(id + '.vue', target), template)
  for (const [, image] of template.matchAll(/(?:src|fallback-src)="\/astryx-assets\/([^"]+)"/g)) if (imageNames.has(image)) assets.add(image)
    generated[component + '/' + name] = id
  }
}
await mkdir(imageTarget, { recursive: true })
for (const image of assets) await copyFile(join(imageDirectory, image), new URL(image, imageTarget))
await writeFile(new URL('../site/astryx/generated.json', import.meta.url), JSON.stringify(generated, null, 2) + '\n')
console.log('Imported ' + Object.keys(generated).length + ' declarative Vue examples.')
