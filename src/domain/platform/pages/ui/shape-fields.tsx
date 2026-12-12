import type { Schemas } from '@/api/api.client'
import { Callout, Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { OptionCards } from '@/domain/branding/pages/ui/option-cards'
import {
  monthlyEstimate,
  nodeOfferHint,
  nodeTypeChanges,
  type ShapeCheck,
  type ShapeForm,
} from '../../adapters/shape'

type Props = {
  options: Schemas.ShapeOptions
  form: ShapeForm
  check: ShapeCheck
  applied?: Schemas.ClusterShape
  onChange: (patch: Partial<ShapeForm>) => void
}

export function ShapeFields({ options, form, check, applied, onChange }: Props) {
  const offers = options.limits.node_types.flatMap((name) =>
    options.node_types.filter((offer) => offer.name === name)
  )
  const estimate = check.shape ? monthlyEstimate(options.node_types, check.shape) : null
  const { limits } = options
  return (
    <>
      <Field label='Node type' error={check.errors.nodeType}>
        <OptionCards
          label='Node type'
          value={form.nodeType}
          onChange={(nodeType) => onChange({ nodeType })}
          options={offers.map((offer) => ({
            value: offer.name,
            hint: nodeOfferHint(offer),
          }))}
        />
      </Field>
      <div className='grid grid-cols-2 gap-3'>
        <Field
          label='Fewest nodes'
          hint={`${limits.min_nodes} to ${limits.max_nodes}`}
          error={check.errors.minNodes}
        >
          <Input
            aria-label='Fewest nodes'
            inputMode='numeric'
            value={form.minNodes}
            aria-invalid={check.errors.minNodes ? true : undefined}
            onChange={(e) => onChange({ minNodes: e.target.value })}
          />
        </Field>
        <Field
          label='Most nodes'
          hint={`${limits.min_nodes} to ${limits.max_nodes}`}
          error={check.errors.maxNodes}
        >
          <Input
            aria-label='Most nodes'
            inputMode='numeric'
            value={form.maxNodes}
            aria-invalid={check.errors.maxNodes ? true : undefined}
            onChange={(e) => onChange({ maxNodes: e.target.value })}
          />
        </Field>
      </div>
      <Field
        label='Volume (GiB)'
        hint={`1 to ${limits.max_volume_gib}`}
        error={check.errors.volume}
      >
        <Input
          aria-label='Volume (GiB)'
          inputMode='numeric'
          value={form.volume}
          aria-invalid={check.errors.volume ? true : undefined}
          onChange={(e) => onChange({ volume: e.target.value })}
        />
      </Field>
      {applied && nodeTypeChanges(applied, check.shape) ? (
        <Callout tone='wa' icon='alert' className='mb-4'>
          The node pool is replaced. A deployment with one replica is interrupted while its pods
          move to the new nodes.
        </Callout>
      ) : null}
      <div className='mb-4 grid gap-1 rounded-md border border-border bg-surface px-3 py-2.5 text-13'>
        <span>
          {estimate ? (
            <>
              <b className='font-medium'>About {estimate.amount}</b> {estimate.label}.
            </>
          ) : (
            'No estimate until the shape is valid.'
          )}
        </span>
        <span className='text-subtle'>
          Fleet:{' '}
          {check.fleet?.text ?? `${options.nodes_in_use} / ${limits.fleet_max_nodes} nodes in use`}
        </span>
      </div>
      {check.blocker ? (
        <Callout tone='er' icon='alert' className='mb-4'>
          {check.blocker}
        </Callout>
      ) : null}
    </>
  )
}
