import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Dropdown from '@radix-ui/react-dropdown-menu'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  useApplications,
  useDeployments,
  useOrganisations,
  useRealms,
  useUsers,
} from '@/api/shared.api'
import { NOTES } from '@/domain/shared/data/notes'
import type { Deployment, Realm } from '@/domain/shared/types'
import { cn } from '@/lib/utils'
import { ID } from '@/domain/shared/data/ids'
import {
  currentRoute,
  deploymentPath,
  go,
  isSpaceRoute,
  orgPath,
  realmPath,
  spacePath,
  useRoute,
  withSearch,
  type Level,
  type SpaceRoute,
} from '@/lib/nav'
import { getSession } from '@/store/session'

import { Icon } from './icons'

type LayerKind = 'sheet' | 'notes' | 'spotlight'

type ToastState = { message: string; leaving: boolean }

type LayerState = {
  layer: LayerKind | null
  sheet: ReactNode
  dialog: { node: ReactNode; open: boolean }
  toast: ToastState | null
}

let state: LayerState = {
  layer: null,
  sheet: null,
  dialog: { node: null, open: false },
  toast: null,
}

const listeners = new Set<() => void>()

function update(next: Partial<LayerState>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getState = () => state

const useLayer = () => useSyncExternalStore(subscribe, getState, getState)

let toastTimer: ReturnType<typeof setTimeout> | undefined

export function toast(message: string) {
  clearTimeout(toastTimer)
  update({ toast: { message, leaving: false } })
  toastTimer = setTimeout(() => {
    update({ toast: { message, leaving: true } })
    toastTimer = setTimeout(() => update({ toast: null }), 160)
  }, 2400)
}

export function openSheet(node: ReactNode) {
  update({ sheet: node, layer: 'sheet' })
}

export function closeLayer() {
  if (state.layer) update({ layer: null })
}

export function openNotes() {
  update({ layer: 'notes' })
}

export function openSpotlight() {
  update({ layer: 'spotlight' })
}

export function openDialog(node: ReactNode) {
  update({ dialog: { node, open: true } })
}

export function closeDialog() {
  if (state.dialog.open) update({ dialog: { ...state.dialog, open: false } })
}

export type ConfirmOptions = {
  title: ReactNode
  body?: ReactNode
  extra?: ReactNode
  confirmLabel: string
  danger?: boolean
  typeToConfirm?: string
  onConfirm: () => void
}

export function confirmDialog(options: ConfirmOptions) {
  openDialog(<ConfirmBody {...options} />)
}

export function infoDialog(title: ReactNode, body: ReactNode) {
  openDialog(
    <DialogFrame
      title={title}
      footer={
        <Button variant='pri' data-autofocus onClick={closeDialog}>
          Done
        </Button>
      }
    >
      {body}
    </DialogFrame>
  )
}

const sheetRegistry = new Map<string, (arg: string) => ReactNode>()
const confirmRegistry = new Map<string, (arg: string) => ConfirmOptions | null>()
const actionRegistry = new Map<string, (arg: string) => void>()

export const registerSheet = (name: string, render: (arg: string) => ReactNode) => {
  sheetRegistry.set(name, render)
}

export const registerConfirm = (name: string, build: (arg: string) => ConfirmOptions | null) => {
  confirmRegistry.set(name, build)
}

export const registerAction = (name: string, run: (arg: string) => void) => {
  actionRegistry.set(name, run)
}

const split = (value: string): [string, string] => {
  const i = value.indexOf(':')
  return i < 0 ? [value, ''] : [value.slice(0, i), value.slice(i + 1)]
}

export function openSheetByKey(key: string) {
  const [name, arg] = split(key)
  const render = sheetRegistry.get(name)
  if (render) openSheet(render(arg))
}

export function confirmByKey(key: string) {
  const [name, arg] = split(key)
  const options = confirmRegistry.get(name)?.(arg)
  if (options) confirmDialog(options)
}

registerAction('theme', (mode) => {
  if (mode === 'light' || mode === 'dark' || mode === 'system') {
    getSession().setMode(mode)
    toast(`Theme: ${mode}`)
  }
})
registerAction('signout', () => getSession().setSignedIn(false))
registerAction('signin', () => {
  getSession().setSignedIn(true)
  toast('Signed in')
})

type PickContext = { deployments?: ReadonlyArray<Deployment>; realms?: ReadonlyArray<Realm> }

const levels: ReadonlyArray<string> = ['o', 'd', 'i', 'p']

function ambient() {
  const route = currentRoute()
  const space = isSpaceRoute(route) ? route : null
  return {
    space,
    orgId: space?.orgId || ID.org.acmeSante,
    deploymentId: space?.deploymentId || ID.dep.acmeProd,
    realmId: space?.realmId || ID.realm.customers,
  }
}

function equivalentTail(route: SpaceRoute | null) {
  if (!route) return 'overview'
  return route.sub && route.sub !== route.rest[0]
    ? route.p
    : [route.p, route.sub].filter(Boolean).join('/')
}

function goTail(value: string, extra?: Record<string, string>) {
  const [lv, ...tail] = value.split('/')
  if (!lv || !levels.includes(lv)) return
  const here = ambient()
  const target = spacePath(
    lv as Level,
    { orgId: here.orgId, deploymentId: here.deploymentId, realmId: here.realmId },
    tail.join('/') || 'overview'
  )
  go(extra ? withSearch(target, extra) : target)
}

export function runPick(value: string, context: PickContext = {}) {
  const [kind, arg] = split(value)
  closeLayer()
  const here = ambient()
  const space = here.space
  const tail = equivalentTail(space)
  if (kind === 'org') {
    go(orgPath(arg, space?.lv === 'o' ? tail : 'overview'))
  } else if (kind === 'dep') {
    const target = context.deployments?.find((d) => d.id === arg)
    if (target?.failure) {
      toast(target.failure)
      return
    }
    if (space?.lv === 'i') {
      const realm = context.realms?.find((r) => r.deploymentId === arg)
      go(
        realm
          ? realmPath(here.orgId, arg, realm.id, tail)
          : deploymentPath(here.orgId, arg, 'overview')
      )
    } else {
      go(deploymentPath(here.orgId, arg, space?.lv === 'd' ? tail : 'overview'))
    }
  } else if (kind === 'realm') {
    go(realmPath(here.orgId, here.deploymentId, arg, space?.lv === 'i' ? tail : 'overview'))
  } else if (kind === 'go') {
    goTail(arg)
  } else if (kind === 'toast') {
    toast(arg)
  } else if (kind === 'sh') {
    openSheetByKey(arg)
  } else if (kind === 'cf') {
    confirmByKey(arg)
  } else if (kind === 'act') {
    const [name, rest] = split(arg)
    actionRegistry.get(name)?.(rest)
  } else if (kind === 'sheet') {
    const [path, sheetKey] = arg.split('|')
    if (path && sheetKey) goTail(path, { sheet: sheetKey })
  }
}

const dimOverlay =
  'fixed inset-0 bg-black/45 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out'

const popItem =
  'flex min-h-7 w-full cursor-pointer items-center gap-2 rounded-sm border-0 bg-transparent px-2 text-left text-[13px] font-medium outline-none'

const kbdClass =
  'ml-auto rounded-sm border border-border bg-surface px-1 font-mono text-[11px] leading-[18px] text-muted-foreground'

export function SheetFrame({
  title,
  footer,
  children,
}: {
  title: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  return (
    <>
      <div className='flex items-center gap-2.5 border-b border-border py-3.5 pr-4 pl-5'>
        <Dialog.Title className='m-0 flex flex-1 flex-wrap items-center gap-2 text-base font-medium'>
          {title}
        </Dialog.Title>
        <Dialog.Close asChild>
          <Button variant='ghost' size='sm-icon' aria-label='Close'>
            <Icon name='x' className='size-4' />
          </Button>
        </Dialog.Close>
      </div>
      <div className='flex-1 overflow-y-auto p-5'>{children}</div>
      <div className='flex flex-wrap justify-end gap-2 border-t border-border px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]'>
        {footer ?? <Button onClick={closeLayer}>Close</Button>}
      </div>
    </>
  )
}

export function DialogFrame({
  title,
  footer,
  children,
}: {
  title: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  return (
    <>
      <Dialog.Title className='m-0 mb-1.5 text-base font-medium'>{title}</Dialog.Title>
      <div>{children}</div>
      <div className='mt-5 flex justify-end gap-2'>{footer}</div>
    </>
  )
}

export function DialogText({ children }: { children: ReactNode }) {
  return <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>{children}</p>
}

function ConfirmBody({
  title,
  body,
  extra,
  confirmLabel,
  danger,
  typeToConfirm,
  onConfirm,
}: ConfirmOptions) {
  const [typed, setTyped] = useState('')
  const locked = typeToConfirm !== undefined && typed !== typeToConfirm
  return (
    <DialogFrame
      title={title}
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'pri'}
            disabled={locked}
            data-autofocus={typeToConfirm === undefined ? '' : undefined}
            onClick={() => {
              closeDialog()
              onConfirm()
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body ? <DialogText>{body}</DialogText> : null}
      {extra}
      {typeToConfirm !== undefined ? (
        <div className='grid gap-1.5'>
          <label htmlFor='dlgIn' className='text-[13px] font-medium'>
            Type <span className='font-mono'>{typeToConfirm}</span> to confirm
          </label>
          <Input
            id='dlgIn'
            data-autofocus=''
            autoComplete='off'
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      ) : null}
    </DialogFrame>
  )
}

const focusMarked = (event: Event) => {
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const marked = target.querySelector<HTMLElement>('[data-autofocus]')
  if (marked) {
    event.preventDefault()
    marked.focus()
  }
}

function SheetHost({ open, node }: { open: boolean; node: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeLayer()}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(dimOverlay, 'z-40')} />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={focusMarked}
          className='fixed top-0 right-0 bottom-0 z-50 flex w-[min(540px,100vw)] flex-col border-l border-border bg-background pt-[env(safe-area-inset-top,0px)] shadow-sheet outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in'
        >
          {node}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function DialogHost({ open, node }: { open: boolean; node: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeDialog()}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(dimOverlay, 'z-[65]')} />
        <Dialog.Content
          role='alertdialog'
          aria-describedby={undefined}
          onOpenAutoFocus={focusMarked}
          className='fixed top-[16vh] left-1/2 z-[70] w-[min(460px,calc(100vw-32px))] -translate-x-1/2 rounded-xl border border-border bg-background p-5 shadow-modal outline-none data-[state=closed]:animate-spl-out data-[state=open]:animate-spl-in'
        >
          {node}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function NotesDrawer() {
  const open = useLayer().layer === 'notes'
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeLayer()}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(dimOverlay, 'z-40')} />
        <Dialog.Content
          aria-describedby={undefined}
          className='fixed top-0 bottom-0 left-0 z-50 flex w-[min(420px,100vw)] flex-col border-r border-border bg-background pt-[env(safe-area-inset-top,0px)] outline-none data-[state=closed]:animate-notes-out data-[state=open]:animate-notes-in'
        >
          <div className='flex items-center border-b border-border py-3 pr-3 pl-5'>
            <Dialog.Title className='m-0 flex-1 text-[15px] font-medium'>
              Notes de maquette
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant='ghost' size='sm-icon' aria-label='Fermer'>
                <Icon name='x' className='size-4' />
              </Button>
            </Dialog.Close>
          </div>
          <div className='overflow-y-auto px-5 pt-4 pb-[calc(24px+env(safe-area-inset-bottom,0px))] text-[13.5px]'>
            {NOTES.map((group) => (
              <section key={group.title}>
                <h3 className='mt-5 mb-2 font-mono text-xs font-normal text-subtle first:mt-0'>
                  {group.title}
                </h3>
                <ol className='m-0 grid gap-2.5 pl-[18px]'>
                  {group.items.map((item) => (
                    <li key={item.title}>
                      <b className='font-medium'>{item.title}</b>
                      <span className='block text-muted-foreground'>{item.why}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            <p className='mt-5 text-[12.5px] text-subtle'>Données d'exemple.</p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type Command = { group: string; label: string; pick: string }

const STATIC_COMMANDS: Command[] = [
  { group: 'Pages', label: 'Logs · acme-prod', pick: 'go:d/observability/logs' },
  { group: 'Pages', label: 'Network access · acme-prod', pick: 'go:d/security' },
  { group: 'Pages', label: 'Login page · customers', pick: 'go:i/branding/login' },
  { group: 'Pages', label: 'Members', pick: 'go:o/settings/members' },
  { group: 'Platform', label: 'Data planes', pick: 'go:p/dataplanes' },
  { group: 'Platform', label: 'Releases', pick: 'go:p/releases' },
  { group: 'Platform', label: 'Organisations', pick: 'go:p/organisations' },
  { group: 'Actions', label: 'Create deployment', pick: 'go:o/deployments/new' },
  { group: 'Actions', label: 'Issue admin access', pick: 'go:d/security' },
  { group: 'Actions', label: 'Restore a backup', pick: 'go:d/backups' },
]

function SpotlightBody() {
  const deployments = useDeployments().data
  const realms = useRealms().data
  const applications = useApplications().data
  const users = useUsers().data
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const commands = useMemo<Command[]>(
    () => [
      ...(deployments ?? []).map((d) => ({
        group: 'Deployments',
        label: d.id,
        pick: `dep:${d.id}`,
      })),
      ...(realms ?? []).map((r) => ({
        group: 'Realms',
        label: `${r.name} · acme-prod`,
        pick: `realm:${r.id}`,
      })),
      ...(applications ?? []).map((a) => ({
        group: 'Applications',
        label: a.name,
        pick: `sheet:i/applications|app:${a.id}`,
      })),
      ...(users ?? []).slice(0, 4).map((u) => ({
        group: 'Users',
        label: u.email,
        pick: `sheet:i/users|user:${u.id}`,
      })),
      ...STATIC_COMMANDS,
    ],
    [deployments, realms, applications, users]
  )

  const visible = useMemo(() => {
    const q = query.toLowerCase()
    return commands.filter((c) => !q || `${c.group} ${c.label}`.toLowerCase().includes(q))
  }, [commands, query])

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-selected=true]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [index])

  const choose = (command: Command | undefined) => {
    if (command) runPick(command.pick, { deployments, realms })
  }

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      setIndex(Math.min(visible.length - 1, index + 1))
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      setIndex(Math.max(0, index - 1))
      e.preventDefault()
    } else if (e.key === 'Enter') {
      choose(visible[index])
    }
  }

  let group = ''
  return (
    <>
      <label className='flex h-12 items-center gap-2 border-b border-border px-2.5'>
        <Icon name='search' className='size-4 text-subtle' />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={onKeyDown}
          placeholder='Search deployments, realms, applications, users, pages'
          autoComplete='off'
          className='h-full w-full border-0 bg-transparent text-sm outline-none placeholder:text-subtle'
        />
        <kbd className={kbdClass}>esc</kbd>
      </label>
      <ul ref={listRef} role='listbox' className='m-0 max-h-[50vh] list-none overflow-y-auto p-1.5'>
        {visible.length ? (
          visible.map((command, i) => {
            const heading = command.group !== group
            group = command.group
            return (
              <li key={`${command.group}:${command.label}:${i}`} role='presentation'>
                {heading ? (
                  <div className='px-2.5 pt-2 pb-1 font-mono text-xs text-subtle'>
                    {command.group}
                  </div>
                ) : null}
                <div
                  role='option'
                  aria-selected={i === index}
                  onClick={() => choose(command)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm',
                    i === index && 'bg-brand-soft text-brand'
                  )}
                >
                  {command.label}
                  {i === index ? (
                    <small className='ml-auto font-mono text-[11px] text-subtle'>enter</small>
                  ) : null}
                </div>
              </li>
            )
          })
        ) : (
          <li className='flex items-center gap-2.5 px-2.5 py-2 text-sm text-subtle'>No results</li>
        )}
      </ul>
    </>
  )
}

export function Spotlight() {
  const open = useLayer().layer === 'spotlight'
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeLayer()}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn(dimOverlay, 'z-40')} />
        <Dialog.Content
          aria-label='Search'
          aria-describedby={undefined}
          className='fixed top-[14vh] left-1/2 z-[45] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-background shadow-spl outline-none data-[state=closed]:animate-spl-out data-[state=open]:animate-spl-in'
        >
          <Dialog.Title className='sr-only'>Search</Dialog.Title>
          <SpotlightBody />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export type MenuEntry =
  | string
  | null
  | {
      label: ReactNode
      pick?: string
      onSelect?: () => void
      danger?: boolean
    }

export function Menu({
  anchor,
  items,
  width = 220,
}: {
  anchor: ReactElement
  items: ReadonlyArray<MenuEntry>
  width?: number
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{anchor}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align='end'
          sideOffset={6}
          collisionPadding={8}
          style={{ width }}
          className='z-[45] origin-(--radix-dropdown-menu-content-transform-origin) rounded-lg border border-border bg-background p-1.5 shadow-pop data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in'
        >
          {items.map((entry, i) => {
            if (entry === null) {
              return <Dropdown.Separator key={i} className='-mx-1.5 my-1 h-px bg-border' />
            }
            if (typeof entry === 'string') {
              return (
                <Dropdown.Label
                  key={i}
                  className='px-2 pt-1.5 pb-0.5 font-mono text-[11.5px] text-subtle'
                >
                  {entry}
                </Dropdown.Label>
              )
            }
            return (
              <Dropdown.Item
                key={i}
                onSelect={() => {
                  entry.onSelect?.()
                  if (entry.pick) runPick(entry.pick)
                }}
                className={cn(popItem, 'data-[highlighted]:bg-surface', entry.danger && 'text-er')}
              >
                {entry.label}
              </Dropdown.Item>
            )
          })}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

type SwitcherKind = 'org' | 'dep' | 'realm'

const SWITCHER_LABEL: Record<SwitcherKind, string> = {
  org: 'Switch organisation',
  dep: 'Switch deployment',
  realm: 'Switch realm',
}

type SwitcherItem = { label: string; hint: string; pick: string }

export function SwitcherPopover({ kind, className }: { kind: SwitcherKind; className?: string }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<Element>(document.body)
  const [query, setQuery] = useState('')
  const organisations = useOrganisations().data
  const deployments = useDeployments().data
  const realms = useRealms().data

  const route = useRoute()
  const orgId = isSpaceRoute(route) ? route.orgId : ''
  const deploymentId = isSpaceRoute(route) ? route.deploymentId : ''
  const realmId = isSpaceRoute(route) ? route.realmId : ''

  const model = useMemo(() => {
    if (kind === 'org') {
      const items: SwitcherItem[] = (organisations ?? []).map((o) => {
        const count = (deployments ?? []).filter((d) => d.orgId === o.id).length
        return {
          label: o.name,
          hint: count ? `${count} deployments` : 'No deployment',
          pick: `org:${o.id}`,
        }
      })
      return {
        title: 'Organisations',
        items,
        current: `org:${orgId}`,
        footer: { label: 'Create organisation', pick: 'act:orgmodal' },
      }
    }
    if (kind === 'dep') {
      const items: SwitcherItem[] = (deployments ?? [])
        .filter((d) => d.orgId === orgId)
        .map((d) => ({ label: d.name, hint: d.label, pick: `dep:${d.id}` }))
      return {
        title: 'Deployments',
        items,
        current: `dep:${deploymentId}`,
        footer: { label: 'New deployment', pick: 'go:o/deployments/new' },
      }
    }
    const items: SwitcherItem[] = (realms ?? [])
      .filter((r) => r.deploymentId === deploymentId)
      .map((r) => ({
        label: r.name,
        hint: `${r.mau.toLocaleString('en-US')} MAU`,
        pick: `realm:${r.id}`,
      }))
    return {
      title: 'Realms',
      items,
      current: `realm:${realmId}`,
      footer: { label: 'New realm', pick: 'sh:newrealm' },
    }
  }, [kind, organisations, deployments, realms, orgId, deploymentId, realmId])

  const onTrigger = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const crumb = e.currentTarget.closest('[data-crumb]') ?? e.currentTarget
    anchor.current = crumb
    setQuery('')
  }

  const shown = model.items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label={SWITCHER_LABEL[kind]}
          onClick={onTrigger}
          className={className}
        >
          <Icon name='chev' className='size-3.5' />
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={model.title} sideOffset={6} collisionPadding={8} className='pb-0'>
        <label className='mb-1 flex h-[30px] items-center gap-2 rounded-md border border-border bg-background px-2 text-[13px] hover:border-border-strong focus-within:border-brand'>
          <Icon name='search' className='size-4 text-subtle' />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${model.title.toLowerCase()}`}
            className='h-full w-full border-0 bg-transparent text-[13px] outline-none placeholder:text-subtle'
          />
        </label>
        <div className='px-2 pt-1.5 pb-0.5 font-mono text-[11.5px] text-subtle'>{model.title}</div>
        <div>
          {shown.map((item) => (
            <button
              key={item.pick}
              type='button'
              onClick={() => {
                setOpen(false)
                runPick(item.pick, { deployments, realms })
              }}
              className={cn(
                popItem,
                item.pick === model.current ? 'bg-brand-soft text-brand' : 'hover:bg-surface'
              )}
            >
              {item.label}
              <small className='ml-auto text-xs font-normal text-subtle'>{item.hint}</small>
            </button>
          ))}
        </div>
        <div className='-mx-2 mt-1 border-t border-border px-2 py-1'>
          <button
            type='button'
            onClick={() => {
              setOpen(false)
              runPick(model.footer.pick, { deployments, realms })
            }}
            className={cn(popItem, 'text-muted-foreground hover:bg-surface')}
          >
            <Icon name='plus' className='size-4' />
            {model.footer.label}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function Toaster() {
  const current = useLayer().toast
  return (
    <div role='status' aria-live='polite'>
      {current ? (
        <div
          className={cn(
            'fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom,0px))] z-[60] max-w-[calc(100vw-32px)] rounded-md bg-foreground px-3.5 py-2.5 text-[13px] text-background',
            current.leaving ? 'animate-fade-out' : 'animate-toast-in'
          )}
        >
          {current.message}
        </div>
      ) : null}
    </div>
  )
}

export function LayerHost() {
  const layer = useLayer()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSpotlight()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <SheetHost open={layer.layer === 'sheet'} node={layer.sheet} />
      <NotesDrawer />
      <Spotlight />
      <DialogHost open={layer.dialog.open} node={layer.dialog.node} />
      <Toaster />
    </>
  )
}
