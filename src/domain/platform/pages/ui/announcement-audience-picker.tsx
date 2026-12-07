import { useState } from 'react'

import { SearchInput } from '@/components/mockup'
import { Checkbox } from '@/components/ui/checkbox'

export type AudienceOrganisation = { id: string; name: string; slug: string }

type Props = {
  organisations: ReadonlyArray<AudienceOrganisation>
  loading: boolean
  selected: string[]
  error: string | undefined
  onChange: (selected: string[]) => void
}

const matches = (organisation: AudienceOrganisation, query: string) =>
  organisation.name.toLowerCase().includes(query) || organisation.slug.toLowerCase().includes(query)

export function AnnouncementAudiencePicker(p: Props) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const known = new Set(p.organisations.map((organisation) => organisation.id))
  const gone = p.loading ? [] : p.selected.filter((id) => !known.has(id))
  const shown = p.organisations.filter((organisation) => matches(organisation, query))

  const toggle = (id: string, checked: boolean) =>
    p.onChange(checked ? [...p.selected, id] : p.selected.filter((other) => other !== id))

  return (
    <div className='grid gap-2'>
      <div className='flex flex-wrap items-center gap-3'>
        <SearchInput value={search} onChange={setSearch} placeholder='Search organisations' />
        <span className='text-12-5 text-subtle'>{p.selected.length} selected</span>
      </div>
      <ul
        aria-label='Organisations'
        className='m-0 max-h-64 list-none overflow-auto rounded-md border border-border p-1'
      >
        {gone.map((id) => (
          <li key={id}>
            <label className='flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-13 hover:bg-muted'>
              <Checkbox checked onCheckedChange={() => toggle(id, false)} />
              <span className='text-muted-foreground'>An organisation that is gone</span>
              <span className='ml-auto font-mono text-xs text-subtle'>{id.slice(0, 8)}</span>
            </label>
          </li>
        ))}
        {shown.map((organisation) => (
          <li key={organisation.id}>
            <label className='flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-13 hover:bg-muted'>
              <Checkbox
                checked={p.selected.includes(organisation.id)}
                onCheckedChange={(checked) => toggle(organisation.id, checked)}
              />
              <span className='min-w-0 truncate'>{organisation.name}</span>
              <span className='ml-auto font-mono text-xs text-subtle'>{organisation.slug}</span>
            </label>
          </li>
        ))}
        {shown.length === 0 && gone.length === 0 ? (
          <li className='px-2 py-3 text-center text-13 text-muted-foreground'>
            {p.loading
              ? 'Loading organisations…'
              : query
                ? 'No organisation matches.'
                : 'No organisation yet.'}
          </li>
        ) : null}
      </ul>
      {p.error ? (
        <span role='alert' className='text-12-5 leading-5 text-er'>
          {p.error}
        </span>
      ) : null}
    </div>
  )
}
