// --- Markdown rendering ---

import MarkdownIt from 'markdown-it'

// `html: false` escapes any raw HTML in the source, so the output is safe to
// bind with v-html — no separate sanitizer required.
const md = new MarkdownIt({
    html: false,
    breaks: true, // single newlines render as <br>
    linkify: true, // bare URLs become clickable links
})

function renderMarkdown(content) {
    if (!content) return ''
    return md.render(content)
}

export function useMarkdown() {
    return { renderMarkdown }
}
