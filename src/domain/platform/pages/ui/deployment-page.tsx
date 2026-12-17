import type { ReactNode } from 'react'

import { Box, Callout, RowList, SectionTitle } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { DeploymentDetail } from '../../adapters/deployment-detail'
import { BackLink, DetailHeader, DetailTitle, Mono, Status } from './cells'

type Props = {
  deployment: DeploymentDetail
  onBack: () => void
  onOrganisation: () => void
  onDataPlane: (() => void) | null
  uptime: ReactNode
  downtime: ReactNode
}

const LinkButton = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button
    type='button'
    onClick={onClick}
    className='cursor-pointer border-0 bg-transparent p-0 text-left text-brand hover:underline'
  >
    {children}
  </button>
)

export function DeploymentPage({
  deployment: d,
  onBack,
  onOrganisation,
  onDataPlane,
  uptime,
  downtime,
}: Props) {
  return (
    <>
      <DetailHeader
        title={
          <DetailTitle
            back={<BackLink label='← Deployments' onClick={onBack} />}
            title={
              <>
                <Mono>{d.name}</Mono> <Status code={d.status} label={d.label} />
              </>
            }
            sub={`${d.organisation} · ${d.offer} · ${d.kind} ${d.version} · ${d.region}`}
          />
        }
        actions={
          <>
            <Button onClick={onOrganisation}>Open organisation</Button>
            {onDataPlane ? <Button onClick={onDataPlane}>Open data plane</Button> : null}
          </>
        }
      />
      {d.failure ? (
        <Callout tone='er' icon='alert' className='mb-4'>
          {d.failure}
        </Callout>
      ) : null}
      <div className='grid grid-cols-2 gap-6 max-[860px]:grid-cols-1'>
        <Box title='Deployment'>
          <RowList
            rows={[
              { label: 'ID', value: <Mono>{d.id}</Mono> },
              { label: 'Namespace', value: <Mono>{d.namespace}</Mono> },
              { label: 'Environment', value: d.environment },
              { label: 'Created', value: d.created },
              { label: 'Deployed', value: d.deployed },
            ]}
          />
        </Box>
        <Box title='Placement'>
          <RowList
            rows={[
              {
                label: 'Organisation',
                value: <LinkButton onClick={onOrganisation}>{d.organisation}</LinkButton>,
              },
              { label: 'Offer', value: d.offer },
              { label: 'Hosting', value: d.hosting },
              {
                label: 'Data plane',
                value: onDataPlane ? (
                  <LinkButton onClick={onDataPlane}>
                    <Mono>{d.dataPlane}</Mono>
                  </LinkButton>
                ) : (
                  d.dataPlane
                ),
              },
              { label: 'Region', value: <Mono>{d.region}</Mono> },
            ]}
          />
        </Box>
        <Box title='Resources'>
          <RowList
            rows={[
              { label: 'CPU', value: d.cpu },
              { label: 'Memory', value: d.memory },
              { label: 'Storage', value: d.storage },
              { label: 'Replicas', value: d.replicas },
              { label: 'Database', value: `${d.databaseInstances} instance(s)` },
            ]}
          />
        </Box>
        <Box title='Operations'>
          <RowList
            rows={[
              { label: 'Auto-upgrade', value: d.autoUpgrade },
              { label: 'Maintenance', value: d.maintenance },
              { label: 'Network', value: d.network },
              { label: 'Log shipping', value: d.logShipping },
              { label: 'Last restore', value: d.lastRestore },
              { label: 'Restored from', value: <Mono muted>{d.restoredFrom}</Mono> },
            ]}
          />
        </Box>
      </div>
      <SectionTitle title='Uptime' />
      {uptime}
      {downtime}
    </>
  )
}
