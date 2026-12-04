import { Box, Callout, DataTable, Meters, SectionTitle, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { DataPlane } from '@/domain/shared/types'
import type { PlacedDeployment } from '../../types'
import { BackLink, DetailHeader, DetailTitle, Mono, NameCell, Status } from './cells'

type Props = {
  plane: DataPlane
  placed: PlacedDeployment[]
  removable: boolean
  onBack: () => void
  onReissue: () => void
  onDrain: () => void
  onUndrain: () => void
  onRemove: () => void
  onMapStandard: () => void
}

const columns: Column<PlacedDeployment>[] = [
  { key: 'name', header: 'Name', cell: (d) => <NameCell name={d.name} /> },
  { key: 'org', header: 'Organisation', cell: (d) => d.organisation },
  { key: 'cpu', header: 'CPU', hideOnMobile: true, cell: (d) => d.cpu },
  { key: 'memory', header: 'Memory', hideOnMobile: true, cell: (d) => d.memory },
  { key: 'status', header: 'Status', cell: (d) => <Status code={d.status} label={d.label} /> },
]

const resource = ([used, max]: [number, number], unit: string) => [
  { label: 'Reserved', value: used, max, text: `${used} / ${max} ${unit}` },
]

export function DataPlanePage({
  plane,
  placed,
  removable,
  onBack,
  onReissue,
  onDrain,
  onUndrain,
  onRemove,
  onMapStandard,
}: Props) {
  const draining = plane.label === 'Draining'
  return (
    <>
      <DetailHeader
        title={
          <DetailTitle
            back={<BackLink label='← Data planes' onClick={onBack} />}
            title={
              <>
                <Mono>{plane.name}</Mono> <Status code={plane.status} label={plane.label} />
              </>
            }
            sub={`${plane.provider} · ${plane.region} · operator ${plane.version} · last report ${plane.lastSeen} · owner ${plane.owner}`}
          />
        }
        actions={
          <>
            <Button onClick={onReissue}>Re-issue credential…</Button>
            {draining ? (
              <Button onClick={onUndrain}>Stop draining</Button>
            ) : (
              <Button variant='outlineDanger' onClick={onDrain}>
                Drain…
              </Button>
            )}
            {removable ? (
              <Button variant='outlineDanger' onClick={onRemove}>
                Remove data plane…
              </Button>
            ) : null}
          </>
        }
      />
      {plane.name === 'de-fra-1' && plane.status === 'wa' ? (
        <Callout tone='er' icon='alert' className='mb-5'>
          <div className='flex items-start gap-2.5'>
            <div className='flex-1'>
              <b className='font-medium'>Storage class "fast-ssd" is missing.</b>{' '}
              <span className='text-muted-foreground'>
                Business deployments ask for it. Install it, or map Business to "standard" on this
                data plane.
              </span>
            </div>
            <Button size='sm' onClick={onMapStandard}>
              Map to "standard"
            </Button>
          </div>
        </Callout>
      ) : null}
      <div className='grid grid-cols-3 gap-6 max-[860px]:grid-cols-1'>
        <Box title='CPU'>
          <Meters items={resource(plane.cpu, 'vCPU')} />
        </Box>
        <Box title='Memory'>
          <Meters items={resource(plane.memory, 'GiB')} />
        </Box>
        <Box title='Storage'>
          <Meters items={resource(plane.storage, 'GiB')} />
        </Box>
      </div>
      <SectionTitle title='Deployments placed here' />
      <Box>
        <DataTable columns={columns} rows={placed} rowKey={(d) => d.id} />
      </Box>
    </>
  )
}
