import MarkdownIt from 'markdown-it'
import type { Token } from 'markdown-it'
import { nodeLinkToken, resolveNodeRef } from '~/utils/graph'
import type { GraphNode } from '~/utils/graph'

// `html: false` escapes raw HTML so the output is safe to bind with v-html.
const md = new MarkdownIt({
  html: false,
  breaks: true, // single newlines render as <br>
  linkify: true, // bare URLs become clickable links
})

let currentNodes: GraphNode[] = []

function escapeHtml(value = ''): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(value = ''): string {
  return escapeHtml(value).replace(/`/g, '&#96;')
}

function parseNodeLinkToken(state: any, silent: boolean): boolean {
  const start = state.pos
  const max = state.posMax
  if (start + 4 > max) return false
  if (
    state.src.charCodeAt(start) !== 0x5b /* [ */ ||
    state.src.charCodeAt(start + 1) !== 0x5b
  )
    return false

  const end = state.src.indexOf(']]', start + 2)
  if (end < 0) return false

  const inner = state.src.slice(start + 2, end)
  if (!inner.trim() || inner.includes('\n')) return false

  const pipe = inner.indexOf('|')
  const rawRef = (pipe === -1 ? inner : inner.slice(0, pipe)).trim()
  const rawLabel = (pipe === -1 ? inner : inner.slice(pipe + 1)).trim()
  if (!rawRef) return false

  if (!silent) {
    const token = state.push('fleuris_node_link', '', 0) as Token & { meta?: { ref: string; label: string } }
    token.meta = { ref: rawRef, label: rawLabel || rawRef }
  }

  state.pos = end + 2
  return true
}

md.inline.ruler.before('link', 'fleuris_node_link', parseNodeLinkToken)

md.renderer.rules.fleuris_node_link = (tokens, idx) => {
  const { ref, label } = (tokens[idx] as Token & { meta?: { ref: string; label: string } }).meta || {}
  const node = resolveNodeRef(currentNodes, ref)

  if (node) {
    const token = nodeLinkToken(node)
    const title = node.title || token
    return `<a href="#node-${escapeAttr(token)}" class="node-link" data-node-link="${escapeAttr(token)}" data-node-id="${escapeAttr(String(node.id))}" title="Open node: ${escapeAttr(title)}">${escapeHtml(label || ref)}</a>`
  }

  return `<span class="node-link node-link-missing" data-node-link-missing="${escapeAttr(ref || '')}" title="Node not found: ${escapeAttr(ref || label || '')}">${escapeHtml(label || ref || '')}</span>`
}

export interface RenderMarkdownOptions {
  nodes?: GraphNode[]
}

export function renderMarkdown(content: unknown, { nodes = [] }: RenderMarkdownOptions = {}): string {
  if (!content) return ''
  currentNodes = Array.isArray(nodes) ? nodes : []
  try {
    return md.render(String(content))
  } finally {
    currentNodes = []
  }
}
