import { useRef, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import type { Schemas } from '@/api/api.client'
import { liveness } from '@/domain/dataplanes/liveness'
import { useDataplanes } from './platform-store'

export interface Outcome {
  ok: boolean
  message: string
}

const RUNNING: Schemas.DeploymentStatus[] = ['successful', 'maintenance', 'upgrading']

/**
 * Asking a data plane for an archive, answered the way the platform would.
 *
 * It refuses for reasons worth reading: a deployment that is not running has
 * nothing to archive, a cluster that has gone quiet would not pick the request
 * up, and a second ask while the first is still on its way is turned down.
 */
export function useBackupAsk(accepted: (row: Schemas.EstateDeployment) => string) {
  const dataplanes = useDataplanes()
  const [asking, setAsking] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  const onItsWay = useRef(new Set<string>())

  const refusalFor = (row: Schemas.EstateDeployment): string | undefined => {
    const { deployment } = row

    if (!RUNNING.includes(deployment.status)) {
      return `${deployment.name} is not running, so there is nothing to archive.`
    }

    if (onItsWay.current.has(deployment.id)) {
      return `An archive is already on its way for ${deployment.name}.`
    }

    const plane = dataplanes.find((entry) => entry.id === deployment.dataplane_id)
    if (plane && liveness(plane) === 'stale' && plane.last_seen_at) {
      return `${plane.region} has not reported for ${formatDistanceToNow(new Date(plane.last_seen_at))}, so it would not pick the request up.`
    }

    return undefined
  }

  const askFor = (row: Schemas.EstateDeployment) => {
    setOutcome(undefined)
    setAsking(row.deployment.id)

    window.setTimeout(() => {
      const refusal = refusalFor(row)
      if (!refusal) onItsWay.current.add(row.deployment.id)

      setAsking(undefined)
      setOutcome(refusal ? { ok: false, message: refusal } : { ok: true, message: accepted(row) })
    }, 600)
  }

  return { asking, outcome, setOutcome, askFor }
}
