import { Box, Callout, DataTable, Meters, SectionTitle, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { DataPlane } from '@/domain/shared/types'
import { planeShapeText } from '../../adapters/shape'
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
  onReshape: () => void
  onRemove: () => void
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
  onReshape,
  onRemove,
}: Props) {
  const draining = plane.label === 'Draining'
  const shapeText = planeShapeText(plane)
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
            sub={`${plane.provider} · ${plane.region} · operator ${plane.version} · last report ${plane.lastSeen} · owner ${plane.owner}${shapeText ? ` · ${shapeText}` : ''}`}
          />
        }
        actions={
          <>
            <Button onClick={onReissue}>Re-issue credential…</Button>
            {plane.reshapable ? <Button onClick={onReshape}>Change shape…</Button> : null}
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
      {plane.reshapeFailure ? (
        <Callout tone='er' icon='alert' className='mb-4'>
          The last shape change failed: {plane.reshapeFailure}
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
