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

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useIdentityApplications, useIdentityUsersPage } from '@/api/identity.api'
import { cachedDeployments, cachedOrganisations, cachedRealms } from '@/api/shared.cache'
import { sharedKeys, useDeployments, useOrganisations, useRealms } from '@/api/shared.api'
import { Skeleton } from '@/components/ui/skeleton'
import { useQueryClient } from '@tanstack/react-query'
import { NOTES } from '@/domain/shared/data/notes'
import type { Deployment, Realm } from '@/domain/shared/types'
import { signOut, switchAccount } from '@/lib/auth'
import { cn } from '@/lib/utils'
import {
  currentRoute,
  deploymentPath,
  go,
  isSpaceRoute,
  orgPath,
  realmPath,
  spacePath,
  SUB,
  TABS,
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
  dialog: { node: ReactNode; open: boolean; onClose?: () => void }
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

export function openDialog(node: ReactNode, onClose?: () => void) {
  const replaced = state.dialog.open ? state.dialog.onClose : undefined
  update({ dialog: { node, open: true, onClose } })
  replaced?.()
}

export function closeDialog() {
  if (!state.dialog.open) return
  const { onClose } = state.dialog
  update({ dialog: { node: state.dialog.node, open: false } })
  onClose?.()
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
registerAction('signout', () => {
  void signOut()
})
registerAction('switchaccount', () => {
  void switchAccount()
})

type PickContext = { deployments?: ReadonlyArray<Deployment>; realms?: ReadonlyArray<Realm> }

const levels: ReadonlyArray<string> = ['o', 'd', 'i', 'p']

function ambient() {
  const route = currentRoute()
  const space = isSpaceRoute(route) ? route : null
  const orgId = space?.orgId || cachedOrganisations()[0]?.id || ''
  const deploymentId =
    space?.deploymentId ||
    cachedDeployments().find((d) => d.orgId === orgId && !d.failure)?.id ||
    ''
  const realmId =
    space?.realmId || cachedRealms().find((r) => r.deploymentId === deploymentId)?.id || ''
  return { space, orgId, deploymentId, realmId }
}

function equivalentTail(route: SpaceRoute | null) {
  if (!route || !TABS[route.lv].some(([key]) => key === route.p)) return 'overview'
  const only = route.rest.length === 1 ? route.rest[0] : undefined
  const known = SUB[route.sk]?.some(([, items]) => items.some(([key]) => key === only))
  return known ? `${route.p}/${only}` : route.p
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
    const deploymentId =
      context.realms?.find((r) => r.id === arg)?.deploymentId ??
      cachedRealms().find((r) => r.id === arg)?.deploymentId ??
      here.deploymentId
    const orgId = cachedDeployments().find((d) => d.id === deploymentId)?.orgId ?? here.orgId
    go(realmPath(orgId, deploymentId, arg, space?.lv === 'i' ? tail : 'overview'))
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

const popItem =
  'flex min-h-7 w-full cursor-pointer items-center gap-2 rounded-sm border-0 bg-transparent px-2 text-left text-13 font-medium outline-none'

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
      <SheetHeader className='flex-row items-center gap-2.5'>
        <SheetTitle className='m-0 flex flex-1 flex-wrap items-center gap-2'>{title}</SheetTitle>
      </SheetHeader>
      <SheetBody>{children}</SheetBody>
      <SheetFooter className='pb-[calc(12px+env(safe-area-inset-bottom,0px))]'>
        {footer ?? <Button onClick={closeLayer}>Close</Button>}
      </SheetFooter>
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
      <DialogTitle className='m-0 mb-1.5'>{title}</DialogTitle>
      <div>{children}</div>
      <DialogFooter className='flex-nowrap'>{footer}</DialogFooter>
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
          <label htmlFor='dlgIn' className='text-13 font-medium'>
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
    <Sheet open={open} onOpenChange={(next) => !next && closeLayer()}>
      <SheetContent
        aria-describedby={undefined}
        onOpenAutoFocus={focusMarked}
        className='w-[min(540px,100vw)] pt-[env(safe-area-inset-top,0px)] outline-none'
      >
        {node}
      </SheetContent>
    </Sheet>
  )
}

function DialogHost({ open, node }: { open: boolean; node: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent
        role='alertdialog'
        aria-describedby={undefined}
        onOpenAutoFocus={focusMarked}
        className='block gap-0 outline-none'
      >
        {node}
      </DialogContent>
    </Dialog>
  )
}

export function NotesDrawer() {
  const open = useLayer().layer === 'notes'
  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeLayer()}>
      <SheetContent
        side='left'
        aria-describedby={undefined}
        className='w-[min(420px,100vw)] pt-[env(safe-area-inset-top,0px)] outline-none'
      >
        <SheetHeader className='flex-row items-center py-3 pl-5'>
          <SheetTitle className='m-0 flex-1 text-[15px]'>Notes de maquette</SheetTitle>
        </SheetHeader>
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
          <p className='mt-5 text-12-5 leading-5 text-subtle'>Données d'exemple.</p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

type Command = { group: string; label: string; pick: string }

const SPOTLIGHT_APPLICATIONS = 20
const SPOTLIGHT_USERS = 4

const STATIC_COMMANDS: Command[] = [
  { group: 'Pages', label: 'Logs · acme-prod', pick: 'go:d/observability/logs' },
  { group: 'Pages', label: 'Network access · acme-prod', pick: 'go:d/security' },
  { group: 'Pages', label: 'Authentication themes · customers', pick: 'go:i/branding/themes' },
  { group: 'Pages', label: 'Members', pick: 'go:o/settings/members' },
  { group: 'Platform', label: 'Data planes', pick: 'go:p/dataplanes' },
  { group: 'Platform', label: 'Locations', pick: 'go:p/locations' },
  { group: 'Platform', label: 'Releases', pick: 'go:p/releases' },
  { group: 'Platform', label: 'Organisations', pick: 'go:p/organisations' },
  { group: 'Actions', label: 'Create deployment', pick: 'go:o/deployments/new' },
  { group: 'Actions', label: 'Issue admin access', pick: 'go:d/security' },
  { group: 'Actions', label: 'Restore a backup', pick: 'go:d/backups' },
]

function SpotlightBody() {
  const route = useRoute()
  const organisationsQuery = useOrganisations()
  const deploymentsQuery = useDeployments()
  const realmsQuery = useRealms()
  const organisations = organisationsQuery.data
  const allDeployments = deploymentsQuery.data
  const allRealms = realmsQuery.data
  const loading =
    organisationsQuery.isLoading || deploymentsQuery.isLoading || realmsQuery.isLoading
  const failed = Boolean(organisationsQuery.error ?? deploymentsQuery.error ?? realmsQuery.error)
  const currentOrgId = isSpaceRoute(route) ? route.orgId : organisations?.[0]?.id
  const deployments = useMemo(
    () => (allDeployments ?? []).filter((d) => d.orgId === currentOrgId),
    [allDeployments, currentOrgId]
  )
  const realms = useMemo(
    () => (allRealms ?? []).filter((r) => deployments.some((d) => d.id === r.deploymentId)),
    [allRealms, deployments]
  )
  const onRealm = isSpaceRoute(route) && route.realmId !== ''
  const applicationPage = useIdentityApplications(1, SPOTLIGHT_APPLICATIONS).data
  const userPage = useIdentityUsersPage(1, SPOTLIGHT_USERS, '').data
  const applications = onRealm ? applicationPage?.rows : undefined
  const users = onRealm ? userPage?.rows : undefined
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const commands = useMemo<Command[]>(
    () => [
      ...deployments.map((d) => ({
        group: 'Deployments',
        label: d.name,
        pick: `dep:${d.id}`,
      })),
      ...realms.map((r) => ({
        group: 'Realms',
        label: `${r.name} · ${deployments.find((d) => d.id === r.deploymentId)?.name ?? ''}`,
        pick: `realm:${r.id}`,
      })),
      ...(applications ?? []).map((a) => ({
        group: 'Applications',
        label: a.name,
        pick: `go:i/applications/${encodeURIComponent(a.id)}`,
      })),
      ...(users ?? []).map((u) => ({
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
          data-autofocus=''
          placeholder='Search deployments, realms, applications, users, pages'
          autoComplete='off'
          className='h-full w-full border-0 bg-transparent text-sm outline-none placeholder:text-subtle'
        />
        <kbd className={kbdClass}>esc</kbd>
      </label>
      <ul ref={listRef} role='listbox' className='m-0 max-h-[50vh] list-none overflow-y-auto p-1.5'>
        {loading ? (
          <li role='presentation' className='grid gap-2 px-2.5 py-2' aria-label='Loading results'>
            <Skeleton className='h-4 w-2/5' />
            <Skeleton className='h-4 w-3/5' />
          </li>
        ) : null}
        {failed ? (
          <li className='px-2.5 py-2 text-sm text-er'>Some results could not be loaded</li>
        ) : null}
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
    <Dialog open={open} onOpenChange={(next) => !next && closeLayer()}>
      <DialogContent
        aria-label='Search'
        aria-describedby={undefined}
        onOpenAutoFocus={focusMarked}
        className='top-[14vh] block w-[min(560px,calc(100vw-32px))] gap-0 overflow-hidden p-0 shadow-spl outline-none'
      >
        <DialogTitle className='sr-only'>Search</DialogTitle>
        <SpotlightBody />
      </DialogContent>
    </Dialog>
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
      disabled?: boolean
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{anchor}</DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        sideOffset={6}
        collisionPadding={8}
        style={{ width }}
        className='z-[45] min-w-0 bg-background p-1.5'
      >
        {items.map((entry, i) => {
          if (entry === null) {
            return <DropdownMenuSeparator key={i} className='-mx-1.5' />
          }
          if (typeof entry === 'string') {
            return <DropdownMenuLabel key={i}>{entry}</DropdownMenuLabel>
          }
          return (
            <DropdownMenuItem
              key={i}
              variant={entry.danger ? 'destructive' : 'default'}
              disabled={entry.disabled}
              onSelect={() => {
                entry.onSelect?.()
                if (entry.pick) runPick(entry.pick)
              }}
              className='cursor-pointer'
            >
              {entry.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type SwitcherKind = 'org' | 'dep' | 'realm'

const SWITCHER_LABEL: Record<SwitcherKind, string> = {
  org: 'Switch organisation',
  dep: 'Switch deployment',
  realm: 'Switch realm',
}

const NOUN = { org: 'organisation', dep: 'deployment', realm: 'realm' } as const

type SwitcherItem = { label: string; hint: string; pick: string }

export function SwitcherPopover({ kind, className }: { kind: SwitcherKind; className?: string }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<Element>(document.body)
  const [query, setQuery] = useState('')
  const client = useQueryClient()
  const organisationsQuery = useOrganisations()
  const deploymentsQuery = useDeployments()
  const realmsQuery = useRealms()
  const organisations = organisationsQuery.data
  const deployments = deploymentsQuery.data
  const realms = realmsQuery.data
  const queries = { org: organisationsQuery, dep: deploymentsQuery, realm: realmsQuery }[kind]

  const route = useRoute()
  const orgId = isSpaceRoute(route) ? route.orgId : ''
  const deploymentId = isSpaceRoute(route) ? route.deploymentId : ''
  const realmId = isSpaceRoute(route) ? route.realmId : ''

  const model = useMemo(() => {
    if (kind === 'org') {
      const items: SwitcherItem[] = (organisations ?? []).map((o) => {
        const count = (deployments ?? []).filter((d) => d.orgId === o.id).length
        const hint = !deployments ? '' : count ? `${count} deployments` : 'No deployment'
        return {
          label: o.name,
          hint,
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
        <label className='mb-1 flex h-[30px] items-center gap-2 rounded-md border border-border bg-background px-2 text-13 hover:border-border-strong focus-within:border-brand'>
          <Icon name='search' className='size-4 text-subtle' />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${model.title.toLowerCase()}`}
            className='h-full w-full border-0 bg-transparent text-13 outline-none placeholder:text-subtle'
          />
        </label>
        <div className='px-2 pt-1.5 pb-0.5 font-mono text-[11.5px] text-subtle'>{model.title}</div>
        <div>
          {queries.isLoading ? (
            <div className='grid gap-2 px-2 py-2' aria-label='Loading'>
              <Skeleton className='h-4 w-3/5' />
              <Skeleton className='h-4 w-2/5' />
            </div>
          ) : null}
          {queries.error ? (
            <div className='flex items-center gap-2 px-2 py-1.5 text-13 text-er'>
              Could not load {model.title.toLowerCase()}
              <button
                type='button'
                onClick={() => void client.invalidateQueries({ queryKey: sharedKeys.all })}
                className='ml-auto cursor-pointer border-0 bg-transparent text-13 text-brand'
              >
                Retry
              </button>
            </div>
          ) : null}
          {!queries.isLoading && !queries.error && !shown.length ? (
            <div className='px-2 py-1.5 text-13 text-subtle'>
              {query ? 'No match' : `No ${NOUN[kind]}`}
            </div>
          ) : null}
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
            'fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom,0px))] z-[60] max-w-[calc(100vw-32px)] rounded-md bg-foreground px-3.5 py-2.5 text-13 text-background',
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
