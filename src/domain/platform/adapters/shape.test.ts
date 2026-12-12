import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'
import { toBuildRequest } from './build'
import {
  checkShape,
  fleetUse,
  monthlyEstimate,
  nodeOfferHint,
  nodeTypeChanges,
  planeShapeText,
  sameShape,
  shapeForm,
  shapeLine,
  validateShape,
} from './shape'

const limits: Schemas.ShapeLimits = {
  node_types: ['DEV1-M', 'DEV1-L'],
  min_nodes: 1,
  max_nodes: 3,
  max_volume_gib: 100,
  fleet_max_nodes: 6,
}

const launch: Schemas.ClusterShape = {
  node_type: 'DEV1-M',
  min_nodes: 1,
  max_nodes: 3,
  volume_gib: 100,
}

const nodeTypes: Schemas.NodeTypeOffer[] = [
  { name: 'DEV1-M', cpu_millis: 3000, memory_mib: 4096, monthly_price: 1500 },
  { name: 'DEV1-L', cpu_millis: 4000, memory_mib: 8192, monthly_price: 3050 },
]

const options = (inUse: number): Schemas.ShapeOptions => ({
  limits,
  launch,
  starter: { ...launch, min_nodes: 2, max_nodes: 2, volume_gib: 40 },
  node_types: nodeTypes,
  nodes_in_use: inUse,
})

describe('shape form', () => {
  it('prefills from a shape and reads it back', () => {
    const form = shapeForm(launch)
    expect(form).toEqual({ nodeType: 'DEV1-M', minNodes: '1', maxNodes: '3', volume: '100' })
    expect(validateShape(form, limits)).toEqual({ shape: launch })
  })

  it('trims the numbers', () => {
    const form = { ...shapeForm(launch), maxNodes: ' 2 ' }
    expect(validateShape(form, limits)).toEqual({ shape: { ...launch, max_nodes: 2 } })
  })

  it('refuses a node type outside the list', () => {
    expect(validateShape({ ...shapeForm(launch), nodeType: 'GP1-S' }, limits)).toEqual({
      errors: { nodeType: 'Choose a node type' },
    })
  })

  it.each(['', '0', '4', '1.5', '-1', 'x'])('refuses %j nodes at the fewest', (minNodes) => {
    const result = validateShape({ ...shapeForm(launch), minNodes }, limits)
    expect('errors' in result && result.errors.minNodes).toBe('Enter a whole number from 1 to 3')
  })

  it('refuses a most below the fewest and a most above the limit', () => {
    const below = validateShape({ ...shapeForm(launch), minNodes: '3', maxNodes: '2' }, limits)
    expect('errors' in below && below.errors).toEqual({ maxNodes: 'At least the fewest nodes' })
    const above = validateShape({ ...shapeForm(launch), maxNodes: '4' }, limits)
    expect('errors' in above && above.errors.maxNodes).toBe('Enter a whole number from 1 to 3')
  })

  it.each(['', '0', '101', '2.5'])('refuses %j GiB', (volume) => {
    const result = validateShape({ ...shapeForm(launch), volume }, limits)
    expect('errors' in result && result.errors.volume).toBe('Enter a whole number from 1 to 100')
  })

  it('accepts the bounds', () => {
    const form = { nodeType: 'DEV1-L', minNodes: '3', maxNodes: '3', volume: '1' }
    expect(validateShape(form, limits)).toEqual({
      shape: { node_type: 'DEV1-L', min_nodes: 3, max_nodes: 3, volume_gib: 1 },
    })
  })
})

describe('estimate and fleet', () => {
  it('prices the nodes at the most nodes', () => {
    expect(monthlyEstimate(nodeTypes, launch)).toEqual({
      amount: '€45',
      label: 'a month at most, excluding tax, for the nodes only',
    })
    expect(
      monthlyEstimate(nodeTypes, { ...launch, node_type: 'DEV1-L', max_nodes: 1 })?.amount
    ).toBe('€30.50')
    expect(monthlyEstimate(nodeTypes, { ...launch, node_type: 'GP1-S' })).toBeNull()
  })

  it('describes a node type and a shape', () => {
    expect(nodeOfferHint(nodeTypes[0]!)).toBe('3 vCPU · 4 GiB · €15 per node')
    expect(shapeLine(launch)).toBe('1–3 × DEV1-M · 100 GiB')
    expect(shapeLine({ ...launch, min_nodes: 2, max_nodes: 2 })).toBe('2 × DEV1-M · 100 GiB')
  })

  it('counts a build with its most nodes', () => {
    expect(checkShape(shapeForm(launch), options(3), 0).fleet).toMatchObject({
      text: '3 / 6 nodes in use',
      asked: 3,
      exceeds: false,
    })
    const refused = checkShape(shapeForm(launch), options(4), 0)
    expect(refused.fleet).toMatchObject({ asked: 3, exceeds: true })
    expect(refused.blocker).toContain('6 in total with 4 in use')
  })

  it('counts a reshape with its growth only', () => {
    const form = shapeForm({ ...launch, max_nodes: 3 })
    expect(checkShape(form, options(6), 3).blocker).toBeNull()
    expect(checkShape(form, options(6), 2).fleet).toMatchObject({ asked: 1, exceeds: true })
    expect(checkShape(shapeForm({ ...launch, max_nodes: 1 }), options(6), 3).fleet?.asked).toBe(0)
  })

  it('blocks on a field error without a fleet line', () => {
    const check = checkShape({ ...shapeForm(launch), volume: '0' }, options(0), 0)
    expect(check).toMatchObject({ shape: null, fleet: null, blocker: 'Fix the highlighted fields' })
  })

  it('exceeds only above the cap', () => {
    expect(fleetUse(4, 6, 2).exceeds).toBe(false)
    expect(fleetUse(4, 6, 3).exceeds).toBe(true)
  })
})

describe('node type change', () => {
  it('flags a changed node type only', () => {
    expect(nodeTypeChanges(launch, { ...launch, node_type: 'DEV1-L' })).toBe(true)
    expect(nodeTypeChanges(launch, { ...launch, max_nodes: 2 })).toBe(false)
    expect(nodeTypeChanges(launch, null)).toBe(false)
  })
})

describe('build request', () => {
  it('carries the shape', () => {
    expect(toBuildRequest({ region: 'fr-par', maxDeployments: 5, shape: launch })).toEqual({
      blueprint: 'launch',
      region: 'fr-par',
      max_deployments: 5,
      shape: launch,
    })
  })
})

describe('plane shape', () => {
  it('tells the applied and the pending shape', () => {
    expect(planeShapeText({ shape: launch, pendingShape: null })).toBe('1–3 × DEV1-M · 100 GiB')
    expect(
      planeShapeText({ shape: launch, pendingShape: { ...launch, node_type: 'DEV1-L' } })
    ).toBe('Reshaping to 1–3 × DEV1-L · 100 GiB')
    expect(planeShapeText({ shape: null, pendingShape: null })).toBeNull()
  })

  it('compares every field', () => {
    expect(sameShape(launch, { ...launch })).toBe(true)
    expect(sameShape(launch, { ...launch, volume_gib: 50 })).toBe(false)
  })
})
