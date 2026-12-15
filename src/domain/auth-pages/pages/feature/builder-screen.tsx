import { useEffect, useReducer, useRef, useState, type MouseEvent } from 'react'

import { useResetAuthPage, useSaveAuthPage } from '@/api/auth-themes.api'
import { confirmDialog, openNotes, toast } from '@/components/mockup/layer'
import { messageOf } from '@/domain/branding/pages/feature/message'
import { Segmented } from '@/components/ui/segmented'
import { go, withSearch } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { pageTypeOf } from '../../data/page-types'
import {
  addNode,
  appendNodes,
  deleteNode,
  dropNode,
  duplicate,
  moveBy,
  setContent,
  setPropOrClear,
} from '../../model/doc-ops'
import { createNode, withFreshIds } from '../../model/create-node'
import { historyReducer, initialHistory } from '../../model/history'
import { checkDocument } from '../../model/guard'
import { blockLabel, findNode, missingBlocks, ROOT } from '../../model/tree'
import type {
  AuthTheme,
  BlockType,
  DropTarget,
  PageDoc,
  PageTypeId,
  PresetDef,
  PropKey,
  PropValue,
} from '../../types'
import { BuilderCanvas } from '../ui/builder-canvas'
import { BuilderLeft } from '../ui/builder-left'
import { BuilderRight } from '../ui/builder-right'
import { BuilderTopbar } from '../ui/builder-topbar'
import type { Device } from '../ui/devices'
import type { EditorBindings } from '../ui/editor-context'
import { type BuilderSearch, type Pane, searchParamsOf } from './builder-search'
import { PortalImageLibrary } from './portal-image-library'
import { pageEditPath, themePath } from './theme-paths'
import type { DragSource } from './use-block-drag'
import { useBlockDrag } from './use-block-drag'

type Ids = { orgId: string; deploymentId: string; realmId: string }

type BuilderScreenProps = {
  themeId: string
  pageType: PageTypeId
  initial: PageDoc
  theme: AuthTheme
  ids: Ids
  search: BuilderSearch
}

const DIALOG_SELECTOR = '[role="dialog"],[role="alertdialog"]'
const PANES: ReadonlyArray<{ value: Pane; label: string }> = [
  { value: 'left', label: 'Blocks' },
  { value: 'canvas', label: 'Page' },
  { value: 'right', label: 'Settings' },
]

const uniqueKey = () => crypto.randomUUID()

export function BuilderScreen({
  themeId,
  pageType,
  initial,
  theme,
  ids,
  search,
}: BuilderScreenProps) {
  const page = pageTypeOf(pageType)
  const [state, dispatch] = useReducer(historyReducer, initial, initialHistory)
  const [selection, setSelection] = useState<string | null>(null)
  const caretPoint = useRef<{ x: number; y: number } | null>(null)
  const scroller = useRef<HTMLElement | null>(null)
  const savePage = useSaveAuthPage(themeId)
  const resetStored = useResetAuthPage(themeId)

  const tree = state.doc.tree
  const selectedId = selection && findNode(tree, selection) ? selection : null
  const selectedNode = selectedId ? (findNode(tree, selectedId)?.node ?? null) : null
  const left = search.left ?? 'blocks'
  const device: Device = search.dev ?? 'desktop'
  const preview = search.preview === 1
  const pane: Pane = preview ? 'canvas' : (search.pane ?? 'canvas')
  const missing = missingBlocks(pageType, tree).length

  const pagesTarget = themePath(ids, themeId)
  const themeTarget = themePath(ids, themeId, 'appearance')
  const editTarget = pageEditPath(ids, themeId, pageType)

  const setSearch = (patch: Partial<BuilderSearch>, replace = false) => {
    const next = { ...search, ...patch }
    go(withSearch(editTarget, searchParamsOf(next)), { replace })
  }

  const commit = (update: (doc: PageDoc) => PageDoc, key: string = uniqueKey()) =>
    dispatch({ type: 'commit', update, key, now: Date.now() })

  const select = (id: string | null) => {
    if (id !== selectedId) setSelection(id)
  }

  const revealSoon = (id: string) =>
    setTimeout(() => {
      document
        .querySelector(`[data-page] [data-nid="${id}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 0)

  const drag = useBlockDrag({
    scroller,
    onDrop: (source: DragSource, drop: DropTarget) => {
      const node = source.id
        ? findNode(tree, source.id)?.node
        : source.type === 'foreign'
          ? undefined
          : createNode(source.type)
      if (!node) return
      commit((doc) => dropNode(doc, node, source.id ?? null, drop.parentId, drop.index))
      setSelection(node.id)
    },
  })

  const addBlock = (type: BlockType) => {
    if (drag.consumeClick()) return
    const node = createNode(type)
    commit((doc) => addNode(doc, selectedId, type, node))
    setSelection(node.id)
    revealSoon(node.id)
  }

  const addPreset = (preset: PresetDef) => {
    const nodes = preset.build()
    commit((doc) => appendNodes(doc, nodes))
    toast(`${preset.label} added`)
  }

  const duplicateBlock = (id: string) => {
    const found = findNode(tree, id)
    if (!found) return
    const copy = withFreshIds(found.node)
    commit((doc) => duplicate(doc, id, copy))
    setSelection(copy.id)
  }

  const deleteBlock = (id: string) => {
    commit((doc) => deleteNode(doc, id))
    setSelection(null)
  }

  const resetPage = () =>
    confirmDialog({
      title: 'Reset this page?',
      body: 'The page goes back to its default layout and is saved right away.',
      confirmLabel: 'Reset page',
      danger: true,
      onConfirm: () => {
        resetStored.mutate(pageType, {
          onSuccess: (page) => {
            const next = page.document
            commit(() => next)
            dispatch({ type: 'saved', snap: JSON.stringify(next) })
            setSelection(null)
            toast('Page reset')
          },
          onError: (error) => toast(messageOf(error)),
        })
      },
    })

  const save = () => {
    if (savePage.isPending) return
    const problem = checkDocument(state.doc)
    if (problem) {
      toast(problem)
      return
    }
    const snap = state.snap
    toast(`Saving ${page.label}…`)
    savePage
      .mutateAsync({ pageType, document: state.doc })
      .then(() => {
        dispatch({ type: 'saved', snap })
        toast(`${page.label} saved`)
      })
      .catch((error: unknown) => toast(messageOf(error)))
  }

  const back = () => {
    if (!state.dirty) return go(pagesTarget)
    confirmDialog({
      title: 'Discard your changes?',
      body: 'This page has edits you have not saved.',
      confirmLabel: 'Discard',
      danger: true,
      onConfirm: () => go(pagesTarget),
    })
  }

  const togglePreview = () => {
    setSelection(null)
    setSearch({ preview: preview ? undefined : 1, pane: undefined })
  }

  const onCanvasClick = (event: MouseEvent<HTMLElement>) => {
    if (drag.consumeClick() || preview) return
    const target =
      event.target instanceof Element ? event.target.closest<HTMLElement>('[data-nid]') : null
    const id = target?.dataset.nid
    caretPoint.current = { x: event.clientX, y: event.clientY }
    select(id && id !== ROOT ? id : null)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      const typing = Boolean(target?.closest('input,textarea,select,[contenteditable="true"]'))
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      const dialogOpen = Boolean(document.querySelector(DIALOG_SELECTOR))
      if (mod && key === 's') {
        event.preventDefault()
        save()
      } else if (mod && key === 'z' && !typing) {
        event.preventDefault()
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' })
      } else if (mod && key === 'y' && !typing) {
        event.preventDefault()
        dispatch({ type: 'redo' })
      } else if (event.key === 'Escape') {
        if (dialogOpen || drag.view) return
        if (preview) setSearch({ preview: undefined })
        else if (selectedId) setSelection(null)
      } else if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        !typing &&
        !dialogOpen &&
        selectedId &&
        !preview
      ) {
        event.preventDefault()
        deleteBlock(selectedId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const editor: EditorBindings = {
    selectedId,
    caretPoint,
    onText: (id, text) => commit((doc) => setContent(doc, id, text), `t${id}`),
    onMove: (id, delta) => commit((doc) => moveBy(doc, id, delta)),
    onDuplicate: duplicateBlock,
    onDelete: deleteBlock,
    onGripDown: (id, type, event) => {
      const node = findNode(tree, id)?.node
      if (node) drag.begin({ id, type, label: blockLabel(node) }, event)
    },
  }

  const onProp = (id: string) => (key: PropKey, value: PropValue) =>
    commit((doc) => setPropOrClear(doc, id, key, value), `p${id}${key}`)

  return (
    <div
      className={cn(
        'flex h-full flex-col bg-background',
        drag.view && 'cursor-grabbing select-none [&_*]:cursor-grabbing!'
      )}
    >
      <BuilderTopbar
        title={page.label}
        dirty={state.dirty}
        missing={missing}
        device={device}
        preview={preview}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        saving={savePage.isPending}
        onBack={back}
        onDevice={(dev) => setSearch({ dev: dev === 'desktop' ? undefined : dev })}
        onPreview={togglePreview}
        onUndo={() => dispatch({ type: 'undo' })}
        onRedo={() => dispatch({ type: 'redo' })}
        onNotes={openNotes}
        onSave={save}
      />
      <div className='hidden border-b border-border bg-surface px-4 py-2 max-[900px]:block'>
        <Segmented
          className='flex w-full [&>button]:flex-1 [&>button]:justify-center'
          value={pane}
          onValueChange={(next) => setSearch({ pane: next === 'canvas' ? undefined : next })}
          options={PANES}
        />
      </div>
      <div
        className={cn(
          'grid min-h-0 flex-1 max-[900px]:grid-cols-[minmax(0,1fr)]',
          preview ? 'grid-cols-[minmax(0,1fr)]' : 'grid-cols-[272px_minmax(0,1fr)_304px]'
        )}
      >
        {preview ? null : (
          <aside
            className={cn(
              'overflow-y-auto border-r border-border max-[900px]:border-0',
              pane !== 'left' && 'max-[900px]:hidden'
            )}
          >
            <BuilderLeft
              tab={left}
              tree={tree}
              selectedId={selectedId}
              onTab={(tab) => setSearch({ left: tab === 'blocks' ? undefined : tab }, true)}
              onAdd={addBlock}
              onPreset={addPreset}
              onSelect={(id) => {
                if (drag.consumeClick()) return
                caretPoint.current = null
                select(id)
              }}
              onDragStart={drag.begin}
            />
          </aside>
        )}
        <BuilderCanvas
          ref={scroller}
          tree={tree}
          theme={theme}
          device={device}
          preview={preview}
          active={pane === 'canvas'}
          editor={editor}
          onClick={onCanvasClick}
        />
        {preview ? null : (
          <aside
            className={cn(
              'overflow-y-auto border-l border-border max-[900px]:border-0',
              pane !== 'right' && 'max-[900px]:hidden'
            )}
          >
            <BuilderRight
              selected={
                selectedNode
                  ? {
                      node: selectedNode,
                      tree,
                      onProp: onProp(selectedNode.id),
                      onContent: (value) =>
                        commit(
                          (doc) => setContent(doc, selectedNode.id, value),
                          `p${selectedNode.id}content`
                        ),
                      imagePicker:
                        selectedNode.type === 'image' ? (
                          <PortalImageLibrary
                            source={selectedNode.p.src}
                            onUse={(url) => onProp(selectedNode.id)('src', url)}
                          />
                        ) : undefined,
                      onSelect: select,
                      onDuplicate: () => duplicateBlock(selectedNode.id),
                      onDelete: () => deleteBlock(selectedNode.id),
                    }
                  : null
              }
              doc={{
                pageType,
                tree,
                themeDest: themeTarget,
                onReset: resetPage,
              }}
            />
          </aside>
        )}
      </div>
      {drag.view ? (
        <>
          <div
            className='pointer-events-none fixed z-[80] max-w-[220px] truncate rounded-md border border-brand bg-background px-2.5 py-1 text-[12.5px] font-medium text-brand shadow-pop'
            style={{ left: drag.view.x + 12, top: drag.view.y + 12 }}
          >
            {drag.view.label}
          </div>
          {drag.view.indicator ? (
            <div
              className='pointer-events-none fixed z-[79] rounded-xs bg-brand shadow-[0_0_0_2px_var(--color-brand-soft)]'
              style={{
                left: drag.view.indicator.x,
                top: drag.view.indicator.y,
                width: drag.view.indicator.w,
                height: drag.view.indicator.h,
              }}
            />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
