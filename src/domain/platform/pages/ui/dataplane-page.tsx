import { Box, Callout, DataTable, Meters, SectionTitle, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { Schemas } from '@/api/api.client'
import type { DataPlane } from '@/domain/shared/types'
import { hostedNotice, OPEN_TEXT } from '../../adapters/access'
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
  access?: Schemas.DataPlaneAccessResponse | null
  onReshape: () => void
  onEditOrganisations: () => void
  onRemove: () => void
  onDeployment: (deployment: PlacedDeployment) => void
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
  access,
  onReshape,
  onEditOrganisations,
  onRemove,
  onDeployment,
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
      {access !== undefined ? (
        <>
          <SectionTitle
            title='Organisations'
            actions={<Button onClick={onEditOrganisations}>Edit organisations…</Button>}
          />
          <OrganisationsSection access={access} />
        </>
      ) : null}
      <SectionTitle title='Deployments placed here' />
      <Box>
        <DataTable columns={columns} rows={placed} rowKey={(d) => d.id} onRowClick={onDeployment} />
      </Box>
    </>
  )
}

function OrganisationsSection({ access }: { access: Schemas.DataPlaneAccessResponse | null }) {
  if (!access) return null
  return (
    <div className='mb-6 grid gap-3'>
      {access.allowed.length === 0 ? (
        <p className='m-0 text-13 text-muted-foreground'>{OPEN_TEXT}</p>
      ) : (
        <ul aria-label='Allowed organisations' className='m-0 flex list-none flex-wrap gap-2 p-0'>
          {access.allowed.map((organisation) => (
            <li key={organisation.id} className='rounded-md border border-border px-2 py-1 text-13'>
              {organisation.name}
              <span className='ml-2 font-mono text-xs text-subtle'>{organisation.slug}</span>
            </li>
          ))}
        </ul>
      )}
      {access.hosted_outside.length > 0 ? (
        <Callout tone='wa' icon='alert'>
          <ul className='m-0 list-none p-0'>
            {access.hosted_outside.map((organisation) => (
              <li key={organisation.id}>{hostedNotice(organisation)}</li>
            ))}
          </ul>
        </Callout>
      ) : null}
    </div>
  )
}
