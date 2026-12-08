import { Box, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'

type DangerViewProps = {
  orgName: string
  deploymentCount: number
}

export function DangerView(props: DangerViewProps) {
  return (
    <>
      <PageHeader title='Danger zone' description='These actions cannot be undone.' />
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
