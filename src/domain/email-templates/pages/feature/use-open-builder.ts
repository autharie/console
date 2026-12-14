import { useEffect } from 'react'

import { useScope } from '@/api/identity.api'
import { closeLayer } from '@/components/mockup/layer'
import { go, realmPath } from '@/lib/nav'

let queued: string | null = null

export function openBuilderAfterSheet(templateId: string) {
  queued = templateId
  closeLayer()
}

export function useOpenBuilder() {
  const scope = useScope()
  return (templateId: string) =>
    go(
      realmPath(
        scope.orgId,
        scope.deploymentId,
        scope.realmId,
        `branding/templates/${templateId}/edit`
      )
    )
}

export function useQueuedBuilder(openSheet: string | undefined) {
  const scope = useScope()
  useEffect(() => {
    if (openSheet || !queued) return
    const templateId = queued
    queued = null
    go(
      realmPath(
        scope.orgId,
        scope.deploymentId,
        scope.realmId,
        `branding/templates/${templateId}/edit`
      )
    )
  }, [openSheet, scope.orgId, scope.deploymentId, scope.realmId])
}
