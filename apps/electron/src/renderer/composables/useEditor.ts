import { inject, provide, reactive } from 'vue'
import type { UnwrapNestedRefs } from 'vue'
import type { useGraphEditor } from './useGraphEditor'

// The graph editor page creates one editor state object and shares it with
// every editor/* component. `reactive()` unwraps the refs/computeds inside so
// templates can use plain `editor.foo` access while writes still land on the
// underlying refs.
const EDITOR_KEY = 'fleuris:graph-editor'

type EditorState = ReturnType<typeof useGraphEditor>
export type GraphEditorContext = UnwrapNestedRefs<EditorState>

export function provideGraphEditor(editor: EditorState) {
  provide(EDITOR_KEY, reactive(editor))
}

export function useGraphEditorContext(): GraphEditorContext {
  const editor = inject<GraphEditorContext>(EDITOR_KEY)
  if (!editor) {
    throw new Error('useGraphEditorContext() must be used inside the graph editor page')
  }
  return editor
}
