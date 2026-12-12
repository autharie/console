import { useState } from 'react'

import {
  platformActions,
  useDataPlaneAccess,
  useHostedCounts,
  usePlatformDataPlanes,
  usePlatformTenants,
} from '@/api/platform.api'
import { Callout } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { hostedAfter, OPEN_HINT, sameIds } from '../../adapters/access'
import { messageOf } from '../../notify'
import { OrganisationsFields } from '../ui/organisations-fields'
import { SheetScope } from './sheet-scope'

export function OrganisationsSheet({ id }: { id: string }) {
  const planes = usePlatformDataPlanes()
  const plane = planes.data?.find((candidate) => candidate.id === id)
  const access = useDataPlaneAccess(id, true)
  const hosted = useHostedCounts(id)
  const tenants = usePlatformTenants()
  const [edited, setEdited] = useState<string[] | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const current = access.data?.allowed.map((organisation) => organisation.id) ?? []
  const selected = edited ?? current
  const unchanged = sameIds(selected, current)
  const staying = access.data
    ? hostedAfter(
        access.data,
        selected,
        hosted.data ?? new Map<string, number>(),
        tenants.data ?? []
      )
    : []

  const submit = async () => {
    if (pending || !access.data) return
    setPending(true)
    setFailure(null)
    try {
      await platformActions.setAllowedOrganisations(id, selected)
      closeLayer()
      toast(
        selected.length === 0 ? 'The plane is open to every organisation' : 'Organisations saved'
      )
    } catch (error) {
      setFailure(messageOf(error))
    }
    setPending(false)
  }

  return (
    <SheetScope>
      <SheetFrame
        title='Edit organisations'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' onClick={submit} disabled={pending || !access.data || unchanged}>
              Save organisations
            </Button>
          </>
        }
      >
        <p className='mt-0 mb-4 text-[13.5px] text-muted-foreground'>
          {plane ? `${plane.name} only hosts the organisations you pick. ` : ''}
          {OPEN_HINT}
        </p>
        {access.data ? (
          <OrganisationsFields
            organisations={tenants.data ?? []}
            loading={tenants.isLoading}
            selected={selected}
            hosted={staying}
            error={failure ?? undefined}
            onChange={setEdited}
          />
        ) : access.error ? (
          <Callout tone='er' icon='alert'>
            {messageOf(access.error)}
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
