import { useState } from 'react'

import { useCan, useLatestRelease } from '@/api/organisation.api'
import { useAddDeployment, useSelectableOffers } from '@/api/shared.api'
import { Callout, Field } from '@/components/mockup'
import { closeDialog, DialogFrame, DialogText, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OfferComparison } from '@/domain/offers/ui/offer-comparison'
import { rememberCreated } from '@/domain/deployment/logic/admin-account'
import { deploymentPath, go, orgPath } from '@/lib/nav'

import { chosenOffer, deploymentRequest, sanitizeName } from '../../adapters/funnel'
import { PERM, missingPermissionMessage } from '../../adapters/permissions'
import { toastError } from './toast-error'

const NO_RELEASE =
  'No FerrisKey release is available on this installation yet. An operator can publish one in Platform, Releases.'

const NO_OFFER = 'No offer is available yet. Ask a platform operator.'

export function NewDeploymentDialog({ orgId }: { orgId: string }) {
  const release = useLatestRelease()
  const latest = release.data ?? null
  const offersQuery = useSelectableOffers()
  const offers = offersQuery.data ?? []
  const canCreate = useCan(orgId, PERM.createInstances)
  const addDeployment = useAddDeployment()
  const [name, setName] = useState('')
  const [offerCode, setOfferCode] = useState('')
  const offer = chosenOffer(offers, offerCode)

  const blocked = !canCreate
    ? missingPermissionMessage('create deployments')
    : release.isSuccess && latest === null
      ? NO_RELEASE
      : offersQuery.isSuccess && offers.length === 0
        ? NO_OFFER
        : undefined

  const submit = () => {
    if (addDeployment.isPending || blocked) return
    if (!name) return toast('Name is required')
    const request = deploymentRequest(orgId, name, latest, offer)
    if (!request) return toast('The latest release is still loading, try again in a moment')
    addDeployment.mutate(request, {
      onSuccess: (created) => {
        if (created) rememberCreated(created.id)
        closeDialog()
        go(created ? deploymentPath(orgId, created.id, 'overview') : orgPath(orgId, 'deployments'))
        toast(`${name} is being created`)
      },
      onError: toastError,
    })
  }

  return (
    <DialogFrame
      title='New deployment'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            variant='pri'
            onClick={submit}
            disabled={addDeployment.isPending || Boolean(blocked) || !name || !offer}
          >
            Create deployment
          </Button>
        </>
      }
    >
      <DialogText>Give it a name. We set it up for you.</DialogText>
      <Field label='Name' hint='Lowercase letters, digits and dashes.'>
        <Input
          autoFocus
          value={name}
          aria-label='Deployment name'
          placeholder='acme-eu'
          onChange={(e) => setName(sanitizeName(e.target.value))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
      </Field>
      {offers.length > 1 ? (
        <OfferComparison offers={offers} selected={offer?.code ?? ''} onSelect={setOfferCode} />
      ) : null}
      {offersQuery.isError ? (
        <Callout tone='er' icon='info'>
          The offers could not be loaded. Close this dialog and try again.
        </Callout>
      ) : null}
      {blocked ? (
        <Callout tone='wa' icon='info'>
          {blocked}
        </Callout>
      ) : null}
    </DialogFrame>
  )
}
