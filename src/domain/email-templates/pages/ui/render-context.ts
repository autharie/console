export type ToolAction = 'up' | 'down' | 'dup' | 'del'

export type RenderContext = {
  editing: boolean
  selectedId: string | null
  onToolAction: (action: ToolAction, id: string) => void
  onHtml: (id: string, html: string) => void
}

export const PREVIEW_CONTEXT: RenderContext = {
  editing: false,
  selectedId: null,
  onToolAction: () => undefined,
  onHtml: () => undefined,
}
