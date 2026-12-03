import { useState } from 'react'

import {
  useAddCidr,
  useDeployment,
  useDeploymentState,
  useIssueGrant,
  useRemoveCidr,
  useRevokeGrant,
} from '@/api/deployment.api'
import { Box, CopyButton, paginate, RowList } from '@/components/mockup'
import { DialogText, infoDialog, toast } from '@/components/mockup/layer'

import { GRANT_DURATIONS, MY_ADDRESS } from '../../data/settings'
import { omitDefault, type SecuritySearch } from '../../search'
import { SecurityView } from '../ui/security-view'
import { DeploymentHeaderFeature } from './deployment-header-feature'
import { useSheetFromUrl } from './use-sheet-from-url'

type Props = {
  orgId: string
  deploymentId: string
  search: SecuritySearch
  onSearch: (patch: Partial<SecuritySearch>) => void
}

const CIDR_V4 = /^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/
const PASSWORD_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'

const randomPassword = (length: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => PASSWORD_CHARS[b % 32]).join('')

function showIssuedAccess(duration: string) {
  infoDialog(
    'Admin access issued',
    <>
      <DialogText>
        Use these to sign in to the FerrisKey admin console. They stop working in {duration}.
      </DialogText>
      <Box>
        <RowList
          rows={[
            { label: 'Username', value: <span className='font-mono'>sa-nathael-9q2m</span> },
            {
              label: 'Password',
              value: (
                <CopyButton value={randomPassword(20)} strong onCopied={() => toast('Copied')} />
              ),
            },
            {
              label: 'Console',
              value: (
                <CopyButton
                  value='https://auth.acme-sante.fr/admin'
                  label='auth.acme-sante.fr/admin'
                  strong
                  onCopied={() => toast('Copied')}
                />
              ),
            },
          ]}
        />
      </Box>
    </>
  )
}

export function SecurityFeature({ orgId, deploymentId, search, onSearch }: Props) {
  const deployment = useDeployment(deploymentId)
  const state = useDeploymentState(deploymentId).data
  const addCidr = useAddCidr(deploymentId)
  const removeCidr = useRemoveCidr(deploymentId)
  const issue = useIssueGrant(deploymentId)
  const revoke = useRevokeGrant(deploymentId)
  const [range, setRange] = useState('')
  const [label, setLabel] = useState('')
  const [duration, setDuration] = useState(GRANT_DURATIONS[0] ?? '15 minutes')
  useSheetFromUrl(search.sheet)

  if (!state) return null

  const pageSize = search.pageSize ?? 10
  const cidrs = paginate(state.cidrs, search.page ?? 1, pageSize)
  const grants = paginate(state.grants, search.gpage ?? 1, pageSize)
  const sizeChange = (size: number) =>
    onSearch({ pageSize: omitDefault(size, 10), page: undefined, gpage: undefined })

  const add = () => {
    const value = range.trim()
    if (!CIDR_V4.test(value)) {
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
      }
    )
  }

  const addMine = () => {
    const mine = `${MY_ADDRESS}/32`
    const done = () => toast('Your address is allowed')
    if (state.cidrs.some((c) => c.range === mine)) done()
    else addCidr.mutate({ range: mine, label: 'My address' }, { onSuccess: done })
  }

  return (
    <SecurityView
      header={
        <DeploymentHeaderFeature
          orgId={orgId}
          deploymentId={deploymentId}
          onUpgrade={() => onSearch({ sheet: 'upgrade' })}
        />
      }
      network={{
        deploymentName: deployment?.name ?? '',
        cidrs: cidrs.rows,
        range,
        label,
        onRange: setRange,
        onLabel: setLabel,
        onAdd: add,
        onAddMine: addMine,
        onRemove: (id) => removeCidr.mutate(id, { onSuccess: () => toast('Range removed') }),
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
        onIssue: () => issue.mutate(duration, { onSuccess: () => showIssuedAccess(duration) }),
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
