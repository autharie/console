import { useState } from 'react'

import { useDeleteLocation } from '@/api/platform.api'
import { Callout } from '@/components/mockup'
import { DialogFrame, DialogText, closeDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { removeBlocker, type Location } from '../../adapters/location'
import { messageOf } from '../../notify'

export function DeleteLocationDialog({ location }: { location: Location }) {
  const remove = useDeleteLocation()
  const [refusal, setRefusal] = useState<string | null>(null)
  const blocker = removeBlocker(location)

  const submit = () => {
    if (remove.isPending || blocker) return
    remove.mutate(
      { provider: location.provider, region: location.region },
      {
        onSuccess: () => {
          closeDialog()
          toast(`${location.key} removed, logged in Trail`)
        },
        onError: (error) => setRefusal(messageOf(error)),
      }
    )
  }

  return (
    <DialogFrame
      title={`Remove ${location.key}?`}
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='danger' onClick={submit} disabled={remove.isPending || blocker !== null}>
            Remove location
          </Button>
        </>
      }
    >
      <DialogText>
        The platform no longer builds clusters in this region. Deployments can no longer pick it. A
        location that still holds clusters cannot be removed: close it instead.
      </DialogText>
      {refusal || blocker ? (
        <Callout tone='er' icon='info'>
          {refusal ?? blocker}
        </Callout>
      ) : null}
    </DialogFrame>
  )
}
