import type { Schemas } from '@/api/api.client'
import { formatEuros } from '@/domain/offers/adapters/price'

export type ShapeForm = { nodeType: string; minNodes: string; maxNodes: string; volume: string }

export type ShapeErrors = Partial<Record<keyof ShapeForm, string>>

export type FleetUse = {
  text: string
  asked: number
  exceeds: boolean
  reason: string | null
}

export type ShapeCheck = {
  shape: Schemas.ClusterShape | null
  errors: ShapeErrors
  fleet: FleetUse | null
  blocker: string | null
}

export type MonthlyEstimate = { amount: string; label: string }

export const shapeForm = (shape: Schemas.ClusterShape): ShapeForm => ({
  nodeType: shape.node_type,
  minNodes: String(shape.min_nodes),
  maxNodes: String(shape.max_nodes),
  volume: String(shape.volume_gib),
})

const whole = (input: string): number | null => {
  const text = input.trim()
  if (!/^\d+$/.test(text)) return null
  const value = Number(text)
  return Number.isSafeInteger(value) ? value : null
}

export function validateShape(
  form: ShapeForm,
  limits: Schemas.ShapeLimits
): { errors: ShapeErrors } | { shape: Schemas.ClusterShape } {
  const errors: ShapeErrors = {}
  const min = whole(form.minNodes)
  const max = whole(form.maxNodes)
  const volume = whole(form.volume)
  const range = `from ${limits.min_nodes} to ${limits.max_nodes}`

  if (!limits.node_types.includes(form.nodeType)) errors.nodeType = 'Choose a node type'
  if (min === null || min < limits.min_nodes || min > limits.max_nodes) {
    errors.minNodes = `Enter a whole number ${range}`
  }
  if (max === null || max < limits.min_nodes || max > limits.max_nodes) {
    errors.maxNodes = `Enter a whole number ${range}`
  } else if (min !== null && !errors.minNodes && max < min) {
    errors.maxNodes = 'At least the fewest nodes'
  }
  if (volume === null || volume < 1 || volume > limits.max_volume_gib) {
    errors.volume = `Enter a whole number from 1 to ${limits.max_volume_gib}`
  }

  if (Object.keys(errors).length > 0 || min === null || max === null || volume === null) {
    return { errors }
  }
  return {
    shape: { node_type: form.nodeType, min_nodes: min, max_nodes: max, volume_gib: volume },
  }
}

export function fleetUse(inUse: number, cap: number, asked: number): FleetUse {
  const exceeds = inUse + asked > cap
  return {
    text: `${inUse} / ${cap} nodes in use`,
    asked,
    exceeds,
    reason: exceeds
      ? `This shape adds ${asked} node${asked === 1 ? '' : 's'}, and the platform clusters may use ${cap} in total with ${inUse} in use.`
      : null,
  }
}

export function checkShape(
  form: ShapeForm,
  options: Schemas.ShapeOptions,
  appliedMaxNodes: number
): ShapeCheck {
  const result = validateShape(form, options.limits)
  if ('errors' in result) {
    return {
      shape: null,
      errors: result.errors,
      fleet: null,
      blocker: 'Fix the highlighted fields',
    }
  }
  const asked = Math.max(0, result.shape.max_nodes - appliedMaxNodes)
  const fleet = fleetUse(options.nodes_in_use, options.limits.fleet_max_nodes, asked)
  return { shape: result.shape, errors: {}, fleet, blocker: fleet.reason }
}

export const monthlyEstimate = (
  nodeTypes: ReadonlyArray<Schemas.NodeTypeOffer>,
  shape: Schemas.ClusterShape
): MonthlyEstimate | null => {
  const node = nodeTypes.find((offer) => offer.name === shape.node_type)
  if (!node) return null
  return {
    amount: formatEuros(node.monthly_price * shape.max_nodes),
    label: 'a month at most, excluding tax, for the nodes only',
  }
}

export const nodeOfferHint = (offer: Schemas.NodeTypeOffer): string =>
  `${offer.cpu_millis / 1000} vCPU · ${offer.memory_mib / 1024} GiB · ${formatEuros(offer.monthly_price)} per node`

export const shapeLine = (shape: Schemas.ClusterShape): string => {
  const nodes =
    shape.min_nodes === shape.max_nodes
      ? String(shape.max_nodes)
      : `${shape.min_nodes}–${shape.max_nodes}`
  return `${nodes} × ${shape.node_type} · ${shape.volume_gib} GiB`
}

export const nodeTypeChanges = (
  applied: Schemas.ClusterShape,
  asked: Schemas.ClusterShape | null
): boolean => asked !== null && asked.node_type !== applied.node_type

export const sameShape = (a: Schemas.ClusterShape, b: Schemas.ClusterShape): boolean =>
  a.node_type === b.node_type &&
  a.min_nodes === b.min_nodes &&
  a.max_nodes === b.max_nodes &&
  a.volume_gib === b.volume_gib

export const planeShapeText = (plane: {
  shape: Schemas.ClusterShape | null
  pendingShape: Schemas.ClusterShape | null
}): string | null => {
  if (plane.pendingShape) return `Reshaping to ${shapeLine(plane.pendingShape)}`
  return plane.shape ? shapeLine(plane.shape) : null
}
