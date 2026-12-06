import { useState } from 'react'

import { useDeleteOffer } from '@/api/platform.api'
import { Callout } from '@/components/mockup'
import { DialogFrame, DialogText, closeDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import type { CatalogueOffer } from '@/domain/offers/types'
import { messageOf } from '../../notify'

export function DeleteOfferDialog({ offer }: { offer: CatalogueOffer }) {
  const remove = useDeleteOffer()
  const [refusal, setRefusal] = useState<string | null>(null)

  const submit = () => {
    if (remove.isPending) return
    remove.mutate(offer.code, {
      onSuccess: () => {
        closeDialog()
        toast(`${offer.name} deleted`)
      },
      onError: (error) => setRefusal(messageOf(error)),
    })
  }

  return (
    <DialogFrame
      title={`Delete ${offer.name}?`}
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='danger' onClick={submit} disabled={remove.isPending}>
            Delete offer
          </Button>
        </>
      }
    >
      <DialogText>
        The offer is removed and can no longer be picked. An offer that deployments still use cannot
        be deleted.
      </DialogText>
      {refusal ? (
        <Callout tone='er' icon='info'>
          {refusal}
        </Callout>
      ) : null}
    </DialogFrame>
  )
}
