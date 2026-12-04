import type { Realm } from '../types'
import { scopedId } from '../ref'

export const toRealms = (deploymentId: string, names: ReadonlyArray<string>): Realm[] =>
  names.map((name) => ({
    id: scopedId(deploymentId, name),
    deploymentId,
    name,
    mau: 0,
    applications: 0,
  }))
