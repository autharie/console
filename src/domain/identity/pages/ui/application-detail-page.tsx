import { useId, type KeyboardEvent, type ReactNode } from 'react'

import { Icon, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { KIND_CARDS } from '../../adapters/application-flow'
import type { ApplicationKind } from '../../adapters/application-form'
import { TECH_LOGOS } from '../../data/tech-logos'
import { LogoMark } from './new-application-steps'

type HeaderProps = {
  name: string
  typeLabel: string
  kind: ApplicationKind | null
  enabled: boolean
  clientId: string
  onBack: () => void
}

export function ApplicationHeader({
  name,
  typeLabel,
  kind,
  enabled,
  clientId,
  onBack,
}: HeaderProps) {
  const logoId = KIND_CARDS.find((card) => card.kind === kind)?.logos[0]
  return (
    <header>
      <Button type='button' variant='link' className='text-muted-foreground' onClick={onBack}>
        <Icon name='back' className='size-4' />
        Back to Applications
      </Button>
      <div className='mt-3.5 flex items-center gap-3.5'>
        <span className='inline-flex size-11 flex-none items-center justify-center rounded-[11px] border border-border bg-background'>
          {logoId ? <LogoMark logo={TECH_LOGOS[logoId]} colored size={24} /> : null}
        </span>
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl/7 font-medium [overflow-wrap:anywhere]'>{name}</h1>
            <Tag>{typeLabel}</Tag>
            <Tag tone={enabled ? 'ok' : 'wa'}>{enabled ? 'Enabled' : 'Disabled'}</Tag>
          </div>
          <p className='mt-0.5 font-mono text-[13px] [overflow-wrap:anywhere] text-muted-foreground'>
            {clientId}
          </p>
        </div>
      </div>
    </header>
  )
}

export type TabItem<T extends string> = { key: T; label: string }

type TabsProps<T extends string> = {
  tabs: ReadonlyArray<TabItem<T>>
  value: T
  onChange: (value: T) => void
  children: ReactNode
}

export function ApplicationTabs<T extends string>({
  tabs,
  value,
  onChange,
  children,
}: TabsProps<T>) {
  const id = useId()
  const tabId = (key: string) => `${id}-tab-${key}`
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.key === value)
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    onChange(tabs[next].key)
    document.getElementById(tabId(tabs[next].key))?.focus()
  }
  return (
    <>
      <div
        role='tablist'
        aria-label='Application sections'
        onKeyDown={move}
        className='mt-4 flex gap-6 overflow-x-auto border-b border-border'
      >
        {tabs.map((tab) => {
          const on = tab.key === value
          return (
            <button
              key={tab.key}
              id={tabId(tab.key)}
              role='tab'
              type='button'
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(tab.key)}
              className={cn(
                'focus-ring -mb-px inline-flex h-11 cursor-pointer items-center border-0 border-b-2 bg-transparent px-0.5 text-[13.5px] whitespace-nowrap',
                on
                  ? 'border-brand font-medium text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div id={`${id}-panel`} role='tabpanel' aria-labelledby={tabId(value)} className='mt-5'>
        {children}
      </div>
    </>
  )
}

type SaveBarProps = {
  changes: number
  saving: boolean
  invalid: boolean
  onDiscard: () => void
  onSave: () => void
}

export function SaveBar({ changes, saving, invalid, onDiscard, onSave }: SaveBarProps) {
  return (
    <div
      role='region'
      aria-label='Unsaved changes'
      className='sticky bottom-3 z-10 mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-background px-4 py-3 shadow-lg'
    >
      <span aria-hidden='true' className='size-2 flex-none rounded-full bg-wa' />
      <span role='status' className='text-[13.5px] font-medium'>
        {changes} unsaved {changes === 1 ? 'change' : 'changes'}
      </span>
      {invalid ? (
        <span className='text-12-5 text-er'>Fix the highlighted fields to save.</span>
      ) : null}
      <span className='ml-auto inline-flex gap-2'>
        <Button type='button' disabled={saving} onClick={onDiscard}>
          Discard
        </Button>
        <Button type='button' variant='pri' disabled={saving || invalid} onClick={onSave}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </span>
    </div>
  )
}
