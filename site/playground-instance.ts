export type PreviewTarget = {
  start: number
  end: number
  name: string
  rect: { x: number; y: number; width: number; height: number }
}
export type Literal = string | number | boolean
type Attribute = { start: number; end: number; literal?: Literal; dynamic: boolean }

function unescapeAttribute(value: string) {
  return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi, entity => {
    const codes: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' }
    const number = entity.startsWith('&#x') ? Number.parseInt(entity.slice(3), 16)
      : entity.startsWith('&#') ? Number.parseInt(entity.slice(2), 10) : NaN
    if (Number.isInteger(number) && number > 0 && number <= 0x10ffff) return String.fromCodePoint(number)
    return codes[entity.toLowerCase()] ?? entity
  })
}

function literalExpression(value?: string): Literal | undefined {
  if (value === undefined) return
  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed === 'string' || typeof parsed === 'boolean' || typeof parsed === 'number' && Number.isFinite(parsed)) return parsed
  } catch {
    if (/^'[^'\\]*'$/.test(value)) return value.slice(1, -1)
  }
}

const kebab = (name: string) => name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()

export function readPlaygroundInstance(source: string, target: PreviewTarget) {
  if (!Number.isInteger(target.start) || !Number.isInteger(target.end) || target.start < 0 || target.end <= target.start) return
  const opening = /^<([A-Za-z][\w.:-]*)\b/.exec(source.slice(target.start, target.end))
  if (!opening || opening[1] !== target.name) return
  const pattern = /\s*([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/y
  const attrs = new Map<string, Attribute>()
  let cursor = target.start + opening[0].length
  let hasSpread = false
  while (cursor < Math.min(target.end, source.length)) {
    if (/^\s*\/?\s*>/.test(source.slice(cursor))) return { attributes: attrs, insertion: cursor, hasSpread }
    pattern.lastIndex = cursor
    const match = pattern.exec(source)
    if (!match) return
    cursor = pattern.lastIndex
    const [, rawName, doubleQuoted, singleQuoted, plain] = match
    const value = doubleQuoted ?? singleQuoted ?? plain
    if (rawName === 'v-bind' || rawName.startsWith('v-bind:[') || rawName.startsWith(':[')) {
      hasSpread = true
      continue
    }
    const start = cursor - match[0].length
    if (rawName === 'v-model' || rawName.startsWith('v-model:')) {
      attrs.set(kebab(rawName.split(':')[1]?.split('.')[0] ?? 'model-value'), { start, end: cursor, dynamic: true })
      continue
    }
    const isBound = rawName.startsWith(':') || rawName.startsWith('v-bind:')
    const key = kebab(rawName.replace(/^(?::|v-bind:)/, '').split('.')[0])
    const decoded = value === undefined ? undefined : unescapeAttribute(value)
    const literal = isBound ? literalExpression(decoded) : decoded ?? true
    attrs.set(key, { start, end: cursor, literal, dynamic: isBound && literal === undefined })
  }
}

export function instanceAttribute(instance: NonNullable<ReturnType<typeof readPlaygroundInstance>>, name: string) {
  return instance.attributes.get(kebab(name))
}

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function updatePlaygroundAttribute(source: string, target: PreviewTarget, prop: string, value?: Literal) {
  const instance = readPlaygroundInstance(source, target)
  if (!instance) return source
  const previous = instanceAttribute(instance, prop)
  if (previous?.dynamic) return source
  const name = kebab(prop)
  if (!/^[a-z][a-z0-9-]*$/.test(name)) return source
  const declaration = value === undefined ? '' : value === true ? ' ' + name
    : typeof value === 'string' ? ` ${name}="${escapeAttribute(value)}"`
      : ` :${name}="${value}"`
  return source.slice(0, previous?.start ?? instance.insertion) + declaration + source.slice(previous?.end ?? instance.insertion)
}
