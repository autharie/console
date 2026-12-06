import { useEffect, useRef } from 'react'

import type { Schemas } from '@/api/api.client'
import { apiMessage, useAdminAccount, useIssueAdminAccount } from '@/api/deployment.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import {
  adminConsoleUrl,
  forgetCreated,
  isServing,
  wasJustCreated,
} from '@/domain/deployment/logic/admin-account'
import { useSession } from '@/store/session'

import { isStopped } from '../../adapters/status'
import { AdminAccountBox, type AdminAccountState } from '../ui/overview-side'
import { showAdminAccount } from './admin-access'

type Props = {
  deploymentId: string
  status: Schemas.DeploymentStatus | undefined
  host: string
}

const GONE: ReadonlyArray<Schemas.DeploymentStatus> = ['failed', 'deleting', 'deleted']

export function AdminAccountFeature({ deploymentId, status, host }: Props) {
  const email = useSession().user?.email ?? ''
  const serving = isServing(status)
  const account = useAdminAccount(deploymentId, email, serving)
  const issue = useIssueAdminAccount(deploymentId)
  const consoleUrl = adminConsoleUrl(host)
  const autoIssued = useRef(false)
  const { mutate } = issue

  useEffect(() => {
    if (account.data === undefined || !wasJustCreated(deploymentId)) return
    forgetCreated(deploymentId)
    if (account.data || autoIssued.current) return
    autoIssued.current = true
    mutate(undefined, {
      onSuccess: (created) => showAdminAccount(created, consoleUrl),
      onError: (error) => toast(apiMessage(error)),
    })
  }, [account.data, deploymentId, consoleUrl, mutate])

  if (status === undefined || GONE.includes(status)) return null

  const run = () => {
    if (issue.isPending) return
    mutate(undefined, {
      onSuccess: (created) => showAdminAccount(created, consoleUrl),
      onError: (error) => toast(apiMessage(error)),
    })
  }

  const reset = () =>
    confirmDialog({
      title: 'Reset your password?',
      body: 'Your current password stops working. A new temporary password is shown once.',
      confirmLabel: 'Reset password',
      onConfirm: run,
    })

  const state: AdminAccountState = !serving
    ? isStopped(status)
      ? 'stopped'
      : 'waiting'
    : !email || account.error
      ? 'failed'
      : account.data === undefined
        ? 'checking'
        : account.data
          ? 'held'
          : 'missing'

  return (
    <AdminAccountBox
      state={state}
      email={email}
      consoleUrl={consoleUrl}
      issuing={issue.isPending}
      failure={email ? apiMessage(account.error) : 'Your email is not known. Sign in again.'}
      onCreate={run}
      onReset={reset}
      onRetry={() => void account.refetch()}
    />
  )
}
