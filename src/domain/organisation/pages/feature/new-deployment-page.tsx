import { useEffect } from 'react'

import { openDialog } from '@/components/mockup/layer'
import { go, orgPath } from '@/lib/nav'

import { useOrgPage } from './use-org-page'
import { NewDeploymentDialog } from './new-deployment-dialog'

export function NewDeploymentPage() {
  const { orgId } = useOrgPage('deployments/new')

  useEffect(() => {
    if (!orgId) return
    go(orgPath(orgId, 'deployments'), { replace: true })
    openDialog(<NewDeploymentDialog orgId={orgId} />)
  }, [orgId])

  return null
}
