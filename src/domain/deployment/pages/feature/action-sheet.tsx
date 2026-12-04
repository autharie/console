import { useAction } from '@/api/deployment.api'
import { RowList, StatusDot, Callout } from '@/components/mockup'
import { closeLayer, SheetFrame } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { actionDetailOf } from '../../adapters/action'
import { firstProblem } from './first-problem'
import { SheetUrlGuard } from './sheet-url-guard'

export function ActionSheet({
  deploymentId,
  actionId,
}: {
  deploymentId: string
  actionId: string
}) {
  const query = useAction(deploymentId, actionId)
  const detail = query.data ? actionDetailOf(query.data, Date.now()) : null

  return (
    <SheetFrame
      title={detail ? detail.row.kind : 'Action'}
      footer={
        <>
          <span className='flex-1' />
          <Button onClick={closeLayer}>Close</Button>
        </>
      }
    >
      <SheetUrlGuard sheetKey={`action:${actionId}`} />
      {firstProblem(query) ??
        (detail ? (
          <>
            <RowList
              rows={[
                {
                  label: 'Status',
                  value: (
                    <StatusDot tone={detail.row.status.tone}>{detail.row.status.label}</StatusDot>
                  ),
                },
                ...detail.steps.map((step) => ({ label: step.label, value: step.at })),
              ]}
            />
            {detail.failure ? (
              <Callout tone='er' icon='alert' className='mt-4'>
                {detail.failure}
              </Callout>
            ) : null}
          </>
        ) : null)}
    </SheetFrame>
  )
}
