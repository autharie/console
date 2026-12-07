import { useBilling, useUpdateCard } from '@/api/organisation.api'
import { Callout } from '@/components/mockup'
import { closeDialog, DialogFrame, DialogText, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { go, orgPath } from '@/lib/nav'

import { toastError } from './toast-error'

export function UpdateCardDialog({ orgId }: { orgId: string }) {
  const billing = useBilling(orgId)
  const update = useUpdateCard()

  const submit = () => {
    if (update.isPending) return
    if (billing.account === null) {
      closeDialog()
      toast('Add your billing details first')
      go(orgPath(orgId, 'settings/general'))
      return
    }
    update.mutate(orgId, {
      onSuccess: (url) => window.location.assign(url),
      onError: toastError,
    })
  }

  return (
    <DialogFrame
      title='Update payment method'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' onClick={submit} disabled={update.isPending}>
            Continue to payment page
          </Button>
        </>
      }
    >
      <DialogText>
        You enter the card on a page hosted by the payment provider. Autharie keeps the last 4
        digits only.
      </DialogText>
      {billing.account === null ? (
        <Callout tone='wa' icon='tri'>
          The organisation has no billing details yet. Fill them in General first.
        </Callout>
      ) : null}
    </DialogFrame>
  )
}
