import { useState } from 'react'

import {
  apiMessage,
  useAddCidr,
  useDeployment,
  useIssueApiClient,
  useNetworkAccess,
  useRemoveCidr,
} from '@/api/deployment.api'
import { paginate } from '@/components/mockup'
import { confirmDialog, toast } from '@/components/mockup/layer'

import { cidrsOf, isCidrV4, rangesOf, removesLastRange } from '../../adapters/network-access'
import { omitDefault, type SecuritySearch } from '../../search'
import { SecurityView } from '../ui/security-view'
import { showAdminAccess } from './admin-access'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { firstProblem } from './first-problem'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: SecuritySearch
  onSearch: (patch: Partial<SecuritySearch>) => void
}

export function SecurityFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const access = useNetworkAccess(deploymentId)
  const addCidr = useAddCidr(deploymentId)
  const removeCidr = useRemoveCidr(deploymentId)
  const issue = useIssueApiClient(deploymentId)
  const [range, setRange] = useState('')
  useSheetFromUrl(search.sheet)

  const header = (
    <DeploymentHeaderFeature
      orgId={orgId}
      deploymentId={deploymentId}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
    />
  )
  const problem = firstProblem(access)
  if (problem || !access.data) {
    return (
      <>
        {header}
        {problem}
      </>
    )
  }

  const name = deployment?.name ?? ''
  const ranges = rangesOf(access.data)
  const pageSize = search.pageSize ?? 10
  const cidrs = paginate(cidrsOf(access.data), search.page ?? 1, pageSize)
  const sizeChange = (size: number) =>
    onSearch({ pageSize: omitDefault(size, 10), page: undefined })

  const add = () => {
    const value = range.trim()
    if (!isCidrV4(value)) {
      toast('Enter a range like 203.0.113.0/24')
      return
    }
    addCidr.mutate(value, {
      onSuccess: () => {
        setRange('')
        toast('Range added')
      },
      onError: (error) => toast(apiMessage(error)),
    })
  }

  const remove = (id: string) => {
    const run = () =>
      removeCidr.mutate(id, {
        onSuccess: () => toast('Range removed'),
        onError: (error) => toast(apiMessage(error)),
      })
    if (!removesLastRange(ranges, id)) return run()
    confirmDialog({
      title: 'Remove the last range?',
      body: `With no range left, any address can reach ${name}.`,
      confirmLabel: 'Remove range',
      danger: true,
      onConfirm: run,
    })
  }

  return (
    <SecurityView
      header={header}
      network={{
        deploymentName: name,
        cidrs: cidrs.rows,
        range,
        onRange: setRange,
        onAdd: add,
        onRemove: remove,
        page: search.page ?? 1,
        pageSize,
        total: cidrs.total,
        onPage: (page) => onSearch({ page: page === 1 ? undefined : page }),
        onPageSize: sizeChange,
      }}
      apiClient={{
        issuing: issue.isPending,
        onIssue: () => {
          if (issue.isPending) return
          issue.mutate(undefined, {
            onSuccess: (issued) => showAdminAccess('API client issued', issued),
            onError: (error) => toast(apiMessage(error)),
          })
        },
      }}
    />
  )
}
