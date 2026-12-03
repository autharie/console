import { useState } from 'react'

import {
  apiMessage,
  useAddCidr,
  useDeployment,
  useIssueGrant,
  useMockSlice,
  useNetworkAccess,
  useRemoveCidr,
  useRevokeGrant,
} from '@/api/deployment.api'
import { paginate } from '@/components/mockup'
import { confirmDialog, toast } from '@/components/mockup/layer'

import { cidrsOf, isCidrV4, rangesOf, removesLastRange } from '../../adapters/network-access'
import { GRANT_DURATIONS, MY_ADDRESS } from '../../data/settings'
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
  const slice = useMockSlice(deploymentId)
  const addCidr = useAddCidr(deploymentId)
  const removeCidr = useRemoveCidr(deploymentId)
  const issue = useIssueGrant(deploymentId)
  const revoke = useRevokeGrant(deploymentId)
  const [range, setRange] = useState('')
  const [label, setLabel] = useState('')
  const [duration, setDuration] = useState(GRANT_DURATIONS[0] ?? '15 minutes')
  useSheetFromUrl(search.sheet)

  const header = (
    <DeploymentHeaderFeature
      orgId={orgId}
      deploymentId={deploymentId}
      onUpgrade={() => onSearch({ sheet: 'upgrade' })}
    />
  )
  const problem = firstProblem(access, slice)
  if (problem || !access.data || !slice.data) {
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
  const cidrs = paginate(cidrsOf(access.data, slice.data.labels), search.page ?? 1, pageSize)
  const grants = paginate(slice.data.grants, search.gpage ?? 1, pageSize)
  const sizeChange = (size: number) =>
    onSearch({ pageSize: omitDefault(size, 10), page: undefined, gpage: undefined })

  const add = () => {
    const value = range.trim()
    if (!isCidrV4(value)) {
      toast('Enter a range like 203.0.113.0/24')
      return
    }
    addCidr.mutate(
      { range: value, label: label.trim() || '—' },
      {
        onSuccess: () => {
          setRange('')
          setLabel('')
          toast('Range added')
        },
        onError: (error) => toast(apiMessage(error)),
      }
    )
  }

  const addMine = () => {
    const mine = `${MY_ADDRESS}/32`
    const done = () => toast('Your address is allowed')
    if (ranges.includes(mine)) done()
    else
      addCidr.mutate(
        { range: mine, label: 'My address' },
        { onSuccess: done, onError: (error) => toast(apiMessage(error)) }
      )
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
        label,
        onRange: setRange,
        onLabel: setLabel,
        onAdd: add,
        onAddMine: addMine,
        onRemove: remove,
        page: search.page ?? 1,
        pageSize,
        total: cidrs.total,
        onPage: (page) => onSearch({ page: page === 1 ? undefined : page }),
        onPageSize: sizeChange,
      }}
      grants={{
        grants: grants.rows,
        durations: GRANT_DURATIONS,
        duration,
        onDuration: setDuration,
        issuing: issue.isPending,
        onIssue: () => {
          if (issue.isPending) return
          issue.mutate(
            { who: 'You' },
            {
              onSuccess: (issued) => showAdminAccess('Admin access issued', issued),
              onError: (error) => toast(apiMessage(error)),
            }
          )
        },
        onRevoke: (id) => revoke.mutate(id, { onSuccess: () => toast('Access revoked') }),
        page: search.gpage ?? 1,
        pageSize,
        total: grants.total,
        onPage: (page) => onSearch({ gpage: page === 1 ? undefined : page }),
        onPageSize: sizeChange,
      }}
    />
  )
}
