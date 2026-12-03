import { Icon } from '@/components/mockup/icons'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { useRemoveOrganisation } from '@/api/shared.api'
import { go, platformPath } from '@/lib/nav'
import { useSession } from '@/store/session'

export function BehalfBar() {
  const { behalf, setBehalf } = useSession()
  const removeOrganisation = useRemoveOrganisation()

  if (!behalf) return null

  const stop = () => {
    const { organisationId, temporaryOrg } = behalf
    setBehalf(null)
    go(platformPath(`organisations/${organisationId}`))
    if (temporaryOrg) removeOrganisation.mutate(organisationId)
    toast('Back to your own account')
  }

  return (
    <div className='flex flex-wrap items-center justify-center gap-2.5 border-b border-wa/30 bg-wa-soft px-4 py-1.5 text-[13px] text-wa'>
      <Icon name='user' className='size-4' />
      <span>
        Acting on behalf of <b className='font-medium'>{behalf.name}</b>. Every action is logged in
        Trail.
      </span>
      <Button size='sm' onClick={stop}>
        Stop
      </Button>
    </div>
  )
}
