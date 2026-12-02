import { agentsFor, type AgentsFixture } from '@/data/deployment-extras/agents'

const databases = new Map<string, AgentsFixture>()

export function agentsDbFor(deploymentId: string): AgentsFixture {
  let db = databases.get(deploymentId)
  if (!db) {
    db = structuredClone(agentsFor(deploymentId))
    databases.set(deploymentId, db)
  }
  return db
}
