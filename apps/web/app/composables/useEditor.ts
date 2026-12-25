import { inject, provide, reactive } from 'vue'

// The graph editor page creates one editor state object and shares it with
// every editor/* component. `reactive()` unwraps the refs/computeds inside so
// templates can use plain `editor.foo` access while writes still land on the
// underlying refs.
const EDITOR_KEY = 'fleuris:graph-editor'

export interface GraphEditorContext {
  canvasRef: HTMLElement | null
  isPanning: boolean
  transform: { x: number; y: number; zoom: number }
  [key: string]: unknown
}

export function provideGraphEditor(editor: GraphEditorContext): void {
  provide(EDITOR_KEY, reactive(editor))
}

export function useGraphEditorContext(): GraphEditorContext {
  const editor = inject(EDITOR_KEY)
  if (!editor) {
    throw new Error('useGraphEditorContext() must be used inside the graph editor page')
  }
  return editor
}
