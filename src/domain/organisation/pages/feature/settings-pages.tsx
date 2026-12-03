import { useState } from 'react'

import {
  useBilling,
  useCredentials,
  useCustomRoles,
  useInvitations,
  useOrgDeployments,
  useOrgMembers,
  useTokens,
  useTransfer,
  orgActions,
} from '@/api/organisation.api'
import { useSetMemberRole } from '@/api/shared.api'
import { paginate } from '@/components/mockup'
import { confirmByKey, toast, type MenuEntry } from '@/components/mockup/layer'
import { go, orgPath } from '@/lib/nav'

import { INVOICES } from '../../data/org-fixtures'
import { PROVIDERS } from '../../data/providers'
import { BillingView } from '../ui/billing-view'
import { CloudView } from '../ui/cloud-view'
import { DangerView } from '../ui/danger-view'
import { GeneralView } from '../ui/general-view'
import { MembersView } from '../ui/members-view'
import { RolesView } from '../ui/roles-view'
import { TokensView } from '../ui/tokens-view'
import { UsageView } from '../ui/usage-view'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'
import { useOpenSheet, useSheetFromUrl } from './use-sheet-param'

export function GeneralPage() {
  const { orgRef, orgName } = useOrgPage('settings/general')
  return (
    <GeneralView
      orgRef={orgRef}
      orgName={orgName}
      onSave={() => toast('Saved')}
      onCopied={() => toast('Copied')}
    />
  )
}

const MEMBER_SHEETS = ['invite']

export function MembersPage() {
  const { orgId, search, update } = useOrgPage('settings/members')
  const members = useOrgMembers().data
  const invitations = useInvitations().data
  const setRole = useSetMemberRole()
  const openSheet = useOpenSheet()
  useSheetFromUrl(MEMBER_SHEETS)

  if (!members || !invitations) return null
  const page = paginate(members, pageNumber(search), pageSizeOf(search))

  return (
    <MembersView
      members={page.rows}
      total={page.total}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      invitations={invitations}
      onInvite={() => openSheet('invite')}
      onRoleChange={(member, role) =>
        setRole.mutate(
          { email: member.email, role },
          { onSuccess: () => toast(`${member.name} is now ${role}`) }
        )
      }
      menuFor={(member): MenuEntry[] => [
        { label: 'View activity', onSelect: () => go(orgPath(orgId, 'audit')) },
        {
          label: 'Resend welcome email',
          onSelect: () => toast(`Welcome email sent to ${member.email}`),
        },
        null,
        {
          label: 'Remove from organisation',
          danger: true,
          onSelect: () => confirmByKey(`rmmember:${member.email}`),
        },
      ]}
      onResend={(invitation) => toast(`Invitation resent to ${invitation.email}`)}
      onRevoke={(invitation) => confirmByKey(`revokeinv:${invitation.id}`)}
      onPageChange={(next) => update({ page: next })}
    />
  )
}

const ROLE_SHEETS = ['neworole']

export function RolesPage() {
  const { search, update } = useOrgPage('settings/roles')
  const roles = useCustomRoles().data
  const openSheet = useOpenSheet()
  useSheetFromUrl(ROLE_SHEETS)

  if (!roles) return null
  const page = paginate(roles, pageNumber(search), pageSizeOf(search))

  return (
    <RolesView
      roles={page.rows}
      total={page.total}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      onNewRole={() => openSheet('neworole')}
      menuFor={(role): MenuEntry[] => [
        {
          label: 'Duplicate',
          onSelect: () =>
            void orgActions.duplicateCustomRole(role.id).then(() => toast('Role duplicated')),
        },
        null,
        {
          label: 'Delete role',
          danger: true,
          onSelect: () => confirmByKey(`delorole:${role.id}`),
        },
      ]}
      onPageChange={(next) => update({ page: next })}
    />
  )
}

const BILLING_SHEETS = ['plans', 'card']

export function BillingPage() {
  const billing = useBilling().data
  const members = useOrgMembers().data
  const openSheet = useOpenSheet()
  useSheetFromUrl(BILLING_SHEETS)

  if (!billing || !members) return null
  return (
    <BillingView
      billing={billing}
      seatsUsed={members.length}
      invoices={INVOICES}
      onChangePlan={() => openSheet('plans')}
      onUpdateCard={() => openSheet('card')}
      onDownload={(invoice) => toast(`${invoice.number}.pdf downloaded`)}
    />
  )
}

export function UsagePage() {
  const { orgId } = useOrgPage('settings/usage')
  const deployments = useOrgDeployments(orgId).data
  if (!deployments) return null
  return <UsageView deployments={deployments} />
}

const CLOUD_SHEETS = ['cloud', 'cred']

export function CloudPage() {
  const { search, update } = useOrgPage('settings/cloud')
  const credentials = useCredentials().data
  const openSheet = useOpenSheet()
  useSheetFromUrl(CLOUD_SHEETS)

  if (!credentials) return null
  const page = paginate(credentials, pageNumber(search), pageSizeOf(search))
  const free = PROVIDERS.filter((p) => !credentials.some((c) => c.provider === p.key))
  const connectMenu: MenuEntry[] = free.length
    ? free.map((p) => ({ label: p.name, onSelect: () => openSheet(`cloud:${p.key}`) }))
    : [
        {
          label: 'Every provider is connected',
          onSelect: () => toast('Manage them from the cards'),
        },
      ]

  return (
    <CloudView
      credentials={page.rows}
      total={page.total}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      connectMenu={connectMenu}
      credentialMenu={(credential): MenuEntry[] => [
        { label: 'Details', onSelect: () => openSheet(`cred:${credential.id}`) },
        {
          label: 'Rotate keys',
          onSelect: () =>
            void orgActions
              .rotateCredential(credential.id)
              .then(() => toast('Keys rotated, the old ones are revoked')),
        },
        null,
        {
          label: 'Remove',
          danger: true,
          onSelect: () => confirmByKey(`rmcred:${credential.id}`),
        },
      ]}
      onManage={(credential) => openSheet(`cred:${credential.id}`)}
      onConnect={(provider) => openSheet(`cloud:${provider}`)}
      onPageChange={(next) => update({ page: next })}
    />
  )
}

const TOKEN_SHEETS = ['newtoken']

export function TokensPage() {
  const { search, update } = useOrgPage('settings/tokens')
  const tokens = useTokens().data
  const openSheet = useOpenSheet()
  useSheetFromUrl(TOKEN_SHEETS)

  if (!tokens) return null
  const page = paginate(tokens, pageNumber(search), pageSizeOf(search))

  return (
    <TokensView
      tokens={page.rows}
      total={page.total}
      page={pageNumber(search)}
      pageSize={pageSizeOf(search)}
      onCreate={() => openSheet('newtoken')}
      menuFor={(token): MenuEntry[] => [
        { label: 'Copy token ID', onSelect: () => toast('Token ID copied') },
        null,
        { label: 'Revoke', danger: true, onSelect: () => confirmByKey(`revoketoken:${token.id}`) },
      ]}
      onPageChange={(next) => update({ page: next })}
    />
  )
}

export function DangerPage() {
  const { orgId, orgName } = useOrgPage('settings/danger')
  const members = useOrgMembers().data
  const deployments = useOrgDeployments(orgId).data
  const transfer = useTransfer().data
  const candidates = (members ?? []).filter((m) => m.role !== 'Owner').map((m) => m.name)
  const [chosen, setChosen] = useState('')
  const newOwner = candidates.includes(chosen) ? chosen : (candidates[0] ?? '')

  if (!members || !deployments || transfer === undefined) return null

  return (
    <DangerView
      orgName={orgName}
      deploymentCount={deployments.length}
      candidates={candidates}
      newOwner={newOwner}
      transfer={transfer}
      onNewOwnerChange={setChosen}
      onTransfer={() => newOwner && confirmByKey(`transfer:${newOwner}`)}
      onCancelTransfer={() =>
        void orgActions.setTransfer(null).then(() => toast('Transfer cancelled'))
      }
    />
  )
}
