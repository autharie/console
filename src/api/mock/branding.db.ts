import { brandingFor, type BrandingFixture } from '@/data/deployment-extras/branding'

const databases = new Map<string, BrandingFixture>()

export function brandingDbFor(deploymentId: string): BrandingFixture {
  let db = databases.get(deploymentId)
  if (!db) {
    db = structuredClone(brandingFor(deploymentId))
    databases.set(deploymentId, db)
  }
  return db
}
