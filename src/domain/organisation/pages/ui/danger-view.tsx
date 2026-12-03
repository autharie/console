import { Box, Callout, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { toChoices } from '../../lib/choices'
import { SelectInput } from './form-parts'

type DangerViewProps = {
  orgName: string
  deploymentCount: number
  candidates: ReadonlyArray<string>
  newOwner: string
  transfer: string | null
  onNewOwnerChange: (name: string) => void
  onTransfer: () => void
  onCancelTransfer: () => void
}

export function DangerView(props: DangerViewProps) {
  return (
    <>
      <PageHeader title='Danger zone' description='These actions cannot be undone.' />
      <Box title='Transfer ownership'>
        <div className='p-4'>
          {props.transfer ? (
            <Callout
              tone='wa'
              icon='tri'
              actions={
                <Button size='sm' onClick={props.onCancelTransfer}>
                  Cancel request
                </Button>
              }
            >
              Waiting for <b>{props.transfer}</b> to accept by email. The request expires in 48
              hours.
            </Callout>
          ) : (
            <>
              <p className='m-0 mb-3 text-muted-foreground'>
                Make another member the owner. You become an Admin.
              </p>
              <div className='flex flex-wrap gap-2'>
                <div className='w-60'>
                  <SelectInput
                    label='New owner'
                    value={props.newOwner}
                    choices={toChoices(props.candidates)}
                    onValueChange={props.onNewOwnerChange}
                    placeholder='Choose a member'
                  />
                </div>
                <Button onClick={props.onTransfer}>Transfer…</Button>
              </div>
            </>
          )}
        </div>
      </Box>
      <div className='mt-6' />
      <Box title='Delete organisation'>
        <div className='p-4'>
          <p className='m-0 mb-3 text-muted-foreground'>
            Deletes {props.orgName}. Possible only once all {props.deploymentCount} deployments are
            deleted.
          </p>
          <Button variant='danger' disabled>
            Delete organisation
          </Button>
        </div>
      </Box>
    </>
  )
}
