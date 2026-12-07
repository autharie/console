import { useState } from 'react'

import { Callout, Field } from '@/components/mockup'
import { closeDialog, DialogFrame, DialogText } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { chosenOffer, sanitizeName } from '../../adapters/funnel'
import { useCreateDeployment } from './use-create-deployment'

export function NewDeploymentDialog({ orgId }: { orgId: string }) {
  const { offers, offersQuery, blocked, pending, create } = useCreateDeployment(orgId)
  const [name, setName] = useState('')
  const offer = chosenOffer(offers, '')

  const submit = () => create(name, offer, closeDialog)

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
            disabled={pending || Boolean(blocked) || !name || !offer}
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
