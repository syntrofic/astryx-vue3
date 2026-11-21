import readline from 'node:readline'
import { component, docsBundle, documentEntry, matchRecords } from './catalog.mjs'

const tools = [
  { name: 'search_components', description: 'Search the versioned Syntrofic UI catalog', inputSchema: {
    type: 'object', properties: { query: { type: 'string' }, track: { type: 'string' } }, additionalProperties: false,
  } },
  { name: 'get_component', description: 'Get documentation for a component or feature', inputSchema: {
    type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false,
  } },
  { name: 'get_documentation', description: 'Read a generated documentation file', inputSchema: {
    type: 'object', properties: { file: { enum: Object.keys(docsBundle()) } }, required: ['file'], additionalProperties: false,
  } },
]
const versions = ['2025-11-25', '2025-06-18', '2025-03-26']
const write = response => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...response }) + '\n')
function contents(text, isError = false) { return { content: [{ type: 'text', text }], ...(isError && { isError: true }) } }
function call(params) {
  const input = params?.arguments ?? {}
  switch (params?.name) {
    case 'search_components':
      return contents(JSON.stringify(matchRecords(typeof input.query === 'string' ? input.query : '')
        .filter(item => !input.track || item.track === input.track).slice(0, 100)))
    case 'get_component': {
      const entry = typeof input.id === 'string' && component(input.id)
      return entry ? contents(documentEntry(entry)) : contents('Unknown component', true)
    }
    case 'get_documentation': {
      const files = docsBundle()
      return typeof input.file === 'string' && Object.hasOwn(files, input.file) ? contents(files[input.file]) : contents('Unknown file', true)
    }
    default: return undefined
  }
}
const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const line of input) {
  let request
  try { request = JSON.parse(line) }
  catch { write({ id: null, error: { code: -32700, message: 'Parse error' } }); continue }
  if (request?.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    write({ id: request?.id ?? null, error: { code: -32600, message: 'Invalid request' } })
    continue
  }
  if (request.id === undefined) continue
  let result
  if (request.method === 'initialize') result = {
    protocolVersion: versions.includes(request.params?.protocolVersion) ? request.params.protocolVersion : versions[0],
    capabilities: { tools: {} }, serverInfo: { name: 'syntrofic-docs', version: '0.1.0' },
  }
  if (request.method === 'ping') result = {}
  if (request.method === 'tools/list') result = { tools }
  if (request.method === 'tools/call') result = call(request.params)
  if (result === undefined) write({ id: request.id, error: { code: -32601, message: 'Method or tool not found' } })
  else write({ id: request.id, result })
}
