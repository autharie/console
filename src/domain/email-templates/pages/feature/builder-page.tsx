import { useEffect, useMemo, useReducer, useRef, type MouseEvent } from 'react'
import { useBlocker, useSearch } from '@tanstack/react-router'

import {
  useEmailTemplate,
  useEmailTemplateVariables,
  useUpdateEmailTemplate,
} from '@/api/email-template.api'
import { EmptyState } from '@/components/mockup'
import { BuilderSkeleton } from '@/components/mockup/builder-skeleton'
import { confirmDialog, openNotes, toast } from '@/components/mockup/layer'
import { QueryError } from '@/domain/branding/pages/feature/query-error'
import { messageOf } from '@/domain/identity/lib/errors'
import { go, realmPath, withSearch } from '@/lib/nav'

import { fromFerriskey, toFerriskey } from '../../adapters/ferriskey-structure'
import {
  EMAIL_TYPES,
  emailTypeLabel,
  type EmailType,
  type TemplateDetail,
} from '../../adapters/template'
import { editorReducer, initEditor } from '../../editor/reducer'
import { presetDoc } from '../../model/presets'
import {
  addNode,
  dropNode,
  duplicateNode,
  findNode,
  isFailure,
  moveBy,
  pathTo,
  removeNode,
  replaceLayout,
  setColumnCount,
  setHtml,
  setProp,
  toggleNetwork,
  type EditResult,
} from '../../model/tree'
import { deviceOf, leftTabOf, paneOf, parseBuilderSearch, patchSearch } from '../../search'
import type { MailDoc, MailNode } from '../../types'
import { BuilderLayout } from '../ui/builder-layout'
import { BuilderLeft } from '../ui/builder-left'
import { BuilderRight, type RightPanelHandlers } from '../ui/builder-right'
import { BuilderTopBar } from '../ui/builder-top-bar'
import { DragLayer } from '../ui/drag-layer'
import { MailCanvas } from '../ui/mail-canvas'
import type { ToolAction } from '../ui/render-context'
import { useBuilderDrag } from './use-builder-drag'
import { useRealmIds } from './use-realm-ids'
import { useRichText } from './use-rich-text'

type Point = { x: number; y: number }

const DIALOG_SELECTOR = '[role="dialog"],[role="alertdialog"]'

const LEAVE_PROMPT = 'You have unsaved changes. Leave this page and discard them?'

function placeCaret(element: Element, point: Point | null) {
  if (!(element instanceof HTMLElement)) return
  element.focus()
  const selection = getSelection()
  if (!selection) return
  let range: Range | null = null
  if (point && document.caretRangeFromPoint) {
    range = document.caretRangeFromPoint(point.x, point.y)
  }
  if (!range || !element.contains(range.startContainer)) {
    range = document.createRange()
    range.selectNodeContents(element)
    range.collapse(false)
  }
  selection.removeAllRanges()
  selection.addRange(range)
}

type SessionProps = {
  template: TemplateDetail
  initial: MailDoc
}

function BuilderSession({ template, initial }: SessionProps) {
  const ids = useRealmIds()
  const search = parseBuilderSearch(useSearch({ strict: false }))
  const [state, dispatch] = useReducer(editorReducer, initial, initEditor)
  const save = useUpdateEmailTemplate()
  const variables = useEmailTemplateVariables(template.emailType, true)
  const richText = useRichText()
  const canvas = useRef<HTMLElement | null>(null)
  const pendingFocus = useRef<{ point: Point | null } | null>(null)
  const latest = useRef({ state, search })
  const leaving = useRef(false)

  const device = deviceOf(search)
  const leftTab = leftTabOf(search)
  const pane = paneOf(search)
  const preview = search.pv === '1'
  const selectedId = preview ? null : state.sel
  const doc = state.doc

  useEffect(() => {
    latest.current = { state, search }
  })

  const here = () =>
    realmPath(ids.orgId, ids.deploymentId, ids.realmId, `branding/templates/${template.id}/edit`)
  const setView = (patch: Parameters<typeof patchSearch>[1]) =>
    go(withSearch(here(), patchSearch(latest.current.search, patch)), { replace: true })

  const commit = (result: EditResult, key: string = crypto.randomUUID()) => {
    if (!result) return
    if (isFailure(result)) {
      toast(result.error)
      return
    }
    dispatch({ type: 'commit', doc: result.doc, sel: result.sel, key, now: Date.now() })
  }

  const select = (id: string | null, point: Point | null = null) => {
    if (id === latest.current.state.sel) return
    pendingFocus.current = { point }
    dispatch({ type: 'select', id })
  }

  useEffect(() => {
    const request = pendingFocus.current
    pendingFocus.current = null
    if (!request || !selectedId) return
    const element = document.querySelector(
      `[data-nid="${CSS.escape(selectedId)}"] [data-rich-text][contenteditable]`
    )
    if (element) placeCaret(element, request.point)
  }, [selectedId])

  useEffect(() => {
    if (!state.sel) return
    document
      .querySelector(`[data-nid="${CSS.escape(state.sel)}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [state.sel])

  const leave = () => go(realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/templates'))

  const confirmDiscard = (onConfirm: () => void) =>
    confirmDialog({
      title: 'Discard your changes?',
      body: 'This template has edits you have not saved.',
      confirmLabel: 'Discard',
      danger: true,
      onConfirm: () => {
        leaving.current = true
        onConfirm()
      },
    })

  useBlocker({
    shouldBlockFn: ({ current, next }) => {
      const stays = leaving.current || !latest.current.state.dirty
      if (stays || current.pathname === next.pathname) return false
      return !window.confirm(LEAVE_PROMPT)
    },
    enableBeforeUnload: () => latest.current.state.dirty && !leaving.current,
  })

  const back = () => {
    if (!latest.current.state.dirty) return leave()
    confirmDiscard(leave)
  }

  const saveNow = () => {
    const current = latest.current.state.doc
    if (save.isPending) return
    save.mutate(
      { id: template.id, structure: toFerriskey(current) },
      {
        onSuccess: () => {
          dispatch({ type: 'saved', doc: current })
          toast(`${template.name} saved`)
        },
        onError: (error) => toast(messageOf(error)),
      }
    )
  }

  const applyPreset = (id: EmailType) => {
    confirmDialog({
      title: `Start from “${emailTypeLabel(id)}”?`,
      body: 'The current layout is replaced. You can undo it afterwards.',
      confirmLabel: 'Replace layout',
      danger: true,
      onConfirm: () => {
        commit({ doc: replaceLayout(latest.current.state.doc, presetDoc(id)), sel: null })
        toast('Layout replaced')
      },
    })
  }

  const toolAction = (action: ToolAction, id: string) => {
    const current = latest.current.state.doc
    if (action === 'up') commit(moveBy(current, id, -1))
    else if (action === 'down') commit(moveBy(current, id, 1))
    else if (action === 'dup') commit(duplicateNode(current, id))
    else commit(removeNode(current, id))
  }

  const handlers: RightPanelHandlers = {
    onSelect: (id) => select(id),
    onProp: (id, key, value) => commit(setProp(doc, id, key, value), `p${id}${key}`),
    onColumns: (id, count) => commit(setColumnCount(doc, id, count)),
    onNetwork: (id, network) => commit(toggleNetwork(doc, id, network)),
    onDuplicate: (id) => commit(duplicateNode(doc, id)),
    onDelete: (id) => commit(removeNode(doc, id)),
    onInsertVariable: richText.insertVariable,
    onFormat: richText.format,
    onLink: richText.link,
  }

  const drag = useBuilderDrag({
    enabled: !preview,
    doc,
    getScroller: () => canvas.current,
    onDrop: (source, target) => commit(dropNode(latest.current.state.doc, source, target)),
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { state: current, search: view } = latest.current
      const target = event.target instanceof Element ? event.target : null
      const inField = Boolean(target?.closest('input,textarea,select,[contenteditable]'))
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      const dialogOpen = Boolean(document.querySelector(DIALOG_SELECTOR))
      if (mod && key === 's') {
        event.preventDefault()
        saveNow()
      } else if (mod && key === 'z' && !inField) {
        event.preventDefault()
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' })
      } else if (mod && key === 'y' && !inField) {
        event.preventDefault()
        dispatch({ type: 'redo' })
      } else if (event.key === 'Escape') {
        if (event.defaultPrevented || dialogOpen) return
        if (view.pv === '1') setView({ pv: false })
        else if (current.sel) dispatch({ type: 'select', id: null })
      } else if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        !inField &&
        !dialogOpen &&
        current.sel &&
        view.pv !== '1'
      ) {
        event.preventDefault()
        commit(removeNode(current.doc, current.sel))
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const onCanvasClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('[data-role="mail"] a')) event.preventDefault()
    if (preview) return
    const node = target?.closest('[data-nid]')
    select(node?.getAttribute('data-nid') ?? null, { x: event.clientX, y: event.clientY })
  }

  const presets = useMemo(
    () =>
      EMAIL_TYPES.map((type) => ({ id: type, name: emailTypeLabel(type), doc: presetDoc(type) })),
    []
  )

  const selected: MailNode | null = selectedId
    ? (findNode(doc.root, selectedId)?.node ?? null)
    : null
  const trail =
    selected && selectedId
      ? (pathTo(doc.root, selectedId) ?? []).flatMap((id) => findNode(doc.root, id)?.node ?? [])
      : []

  return (
    <>
      <BuilderLayout
        pane={pane}
        preview={preview}
        canvasRef={(element) => {
          canvas.current = element
        }}
        onPane={(next) => setView({ pane: next })}
        onCanvasClick={onCanvasClick}
        top={
          <BuilderTopBar
            name={template.name}
            dirty={state.dirty}
            device={device}
            preview={preview}
            canUndo={state.past.length > 0}
            canRedo={state.future.length > 0}
            saving={save.isPending}
            onBack={back}
            onDevice={(next) => setView({ dev: next })}
            onPreview={() => setView({ pv: !preview, pane: 'canvas' })}
            onUndo={() => dispatch({ type: 'undo' })}
            onRedo={() => dispatch({ type: 'redo' })}
            onNotes={openNotes}
            onSave={saveNow}
          />
        }
        left={
          <BuilderLeft
            tab={leftTab}
            onTab={(next) => setView({ lt: next })}
            doc={doc}
            selectedId={selectedId}
            presets={presets}
            onSelect={(id) => select(id)}
            onPreset={applyPreset}
            onAdd={(kind) => commit(addNode(doc, state.sel, kind))}
          />
        }
        canvas={
          <MailCanvas
            doc={doc}
            device={device}
            ctx={{
              editing: !preview,
              selectedId,
              onToolAction: toolAction,
              onHtml: (id, html) => commit(setHtml(latest.current.state.doc, id, html), `t${id}`),
            }}
          />
        }
        right={
          <BuilderRight
            doc={doc}
            variables={variables.data ?? []}
            handlers={handlers}
            selected={selected}
            trail={trail}
          />
        }
      />
      <DragLayer ghost={drag.ghost} indicator={drag.indicator} />
    </>
  )
}

function openable(detail: TemplateDetail): { doc: MailDoc } | { error: string } {
  try {
    return { doc: fromFerriskey(detail.structure) }
  } catch (error) {
    return { error: messageOf(error) }
  }
}

export function EmailBuilderPage() {
  const ids = useRealmIds()
  const query = useEmailTemplate(ids.templateId, { fresh: true })
  const detail = query.isFetchedAfterMount ? query.data : undefined
  const opened = detail ? openable(detail) : null
  if (!detail || !opened) {
    if (query.error) {
      return (
        <div className='p-6'>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </div>
      )
    }
    return <BuilderSkeleton canvas='email' hint='Asking the data plane for the template…' />
  }
  if ('error' in opened) {
    return (
      <div className='p-6'>
        <EmptyState>{`This template cannot be opened in the builder. ${opened.error}`}</EmptyState>
      </div>
    )
  }
  return <BuilderSession key={detail.id} template={detail} initial={opened.doc} />
}
