import { useEffect, useMemo, useReducer, useRef, type MouseEvent } from 'react'
import { useSearch } from '@tanstack/react-router'

import { useEmailTemplates, useSaveEmailTemplate } from '@/api/email-template.api'
import { EmptyState } from '@/components/mockup'
import { confirmDialog, openNotes, toast } from '@/components/mockup/layer'
import { Spinner } from '@/components/ui/spinner'
import { go, realmPath, withSearch } from '@/lib/nav'

import { MAX_IMAGE_BYTES, TEST_RECIPIENT } from '../../data/builder-constants'
import { editorReducer, initEditor } from '../../editor/reducer'
import { presetDoc, startingDoc } from '../../model/presets'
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
  setDocColour,
  setDocText,
  setHtml,
  setProp,
  toggleNetwork,
  type EditResult,
} from '../../model/tree'
import { deviceOf, leftTabOf, paneOf, parseBuilderSearch, patchSearch } from '../../search'
import type { EmailTemplate, MailNode } from '../../types'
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
  template: EmailTemplate
  templates: EmailTemplate[]
}

function BuilderSession({ template, templates }: SessionProps) {
  const ids = useRealmIds()
  const search = parseBuilderSearch(useSearch({ strict: false }))
  const [state, dispatch] = useReducer(editorReducer, template, (t) => initEditor(startingDoc(t)))
  const save = useSaveEmailTemplate()
  const richText = useRichText()
  const canvas = useRef<HTMLElement | null>(null)
  const pendingFocus = useRef<{ point: Point | null } | null>(null)
  const latest = useRef({ state, search })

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

  const back = () => {
    if (!latest.current.state.dirty) return leave()
    confirmDialog({
      title: 'Discard your changes?',
      body: 'This template has edits you have not saved.',
      confirmLabel: 'Discard',
      danger: true,
      onConfirm: leave,
    })
  }

  const saveNow = () => {
    const current = latest.current.state.doc
    save.mutate(
      { id: template.id, subject: current.subject, doc: JSON.stringify(current) },
      {
        onSuccess: () => {
          dispatch({ type: 'saved', doc: current })
          toast(`${template.name} saved`)
        },
      }
    )
  }

  const applyPreset = (id: string) => {
    const target = templates.find((entry) => entry.id === id)
    if (!target) return
    confirmDialog({
      title: `Start from “${target.name}”?`,
      body: 'The current layout is replaced. You can undo it afterwards.',
      confirmLabel: 'Replace layout',
      danger: true,
      onConfirm: () => {
        commit({ doc: replaceLayout(latest.current.state.doc, presetDoc(target)), sel: null })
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

  const uploadImage = (id: string, file: File) => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast('Use an image under 400 KB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commit(setProp(latest.current.state.doc, id, 'src', reader.result))
      }
    }
    reader.readAsDataURL(file)
  }

  const handlers: RightPanelHandlers = {
    onSelect: (id) => select(id),
    onProp: (id, key, value) => commit(setProp(doc, id, key, value), `p${id}${key}`),
    onDocText: (key, value) => commit({ doc: setDocText(doc, key, value) }, `d${key}`),
    onDocColour: (key, value) => commit({ doc: setDocColour(doc, key, value) }),
    onColumns: (id, count) => commit(setColumnCount(doc, id, count)),
    onNetwork: (id, network) => commit(toggleNetwork(doc, id, network)),
    onImage: uploadImage,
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
    () => templates.map((entry) => ({ id: entry.id, name: entry.name, doc: presetDoc(entry) })),
    [templates]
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
            onTest={() => toast(`Test sent to ${TEST_RECIPIENT}`)}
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
            variables={template.variables}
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

export function EmailBuilderPage() {
  const ids = useRealmIds()
  const { data } = useEmailTemplates()
  if (!data) {
    return (
      <div className='grid h-full place-items-center'>
        <Spinner />
      </div>
    )
  }
  const template = data.find((entry) => entry.id === ids.templateId)
  if (!template) return <EmptyState>This template does not exist.</EmptyState>
  return <BuilderSession key={template.id} template={template} templates={data} />
}
