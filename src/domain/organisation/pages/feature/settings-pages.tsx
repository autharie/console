import { useState } from 'react'

import {
  orgActions,
  useApiTokens,
  useBilling,
  useCan,
  useCredentials,
  useCustomRoles,
  useInvitations,
  useOrgDeployments,
  useOrgMembers,
  useOrgUsageSeries,
  useRevokeApiToken,
  usePutBillingAccount,
  useSetOrganisationMcp,
  useDeploymentsBilling,
  useStatements,
} from '@/api/organisation.api'
import { useCloudProviders, useOrganisation, useSetMemberRole } from '@/api/shared.api'
import { paginate } from '@/components/mockup'
import {
  confirmByKey,
  confirmDialog,
  openDialog,
  toast,
  type MenuEntry,
} from '@/components/mockup/layer'
import { go, orgPath } from '@/lib/nav'
import { safeExternalUrl } from '@/lib/safe-url'

import { toTokenRow } from '../../adapters/api-token'
import { connectableProviders } from '../../adapters/credential'
import { MCP_OFF_BODY, MCP_OFF_TITLE, mcpDisabled, mcpToggleStep } from '../../adapters/mcp'
import { PERM, missingPermissionMessage } from '../../adapters/permissions'
import { NO_ROLE } from '../../adapters/invitation'
import { roleChoices } from '../../adapters/role'
import { PROVIDERS } from '../../data/providers'
import { BillingView } from '../ui/billing-view'
import { CloudView } from '../ui/cloud-view'
import { DangerView } from '../ui/danger-view'
import { GeneralView, type GeneralForm } from '../ui/general-view'
import { MembersView } from '../ui/members-view'
import { QueryGate } from '../ui/query-state'
import { RolesView } from '../ui/roles-view'
import { TokensView } from '../ui/tokens-view'
import { UsageView } from '../ui/usage-view'
import { toastError } from './toast-error'
import { UpdateCardDialog } from './update-card-dialog'
import { pageNumber, pageSizeOf, useOrgPage } from './use-org-page'
import { useOpenSheet, useSheetFromUrl } from '@/lib/sheet-param'

const guarded = (allowed: boolean, action: string, run: () => void) => () =>
  allowed ? run() : toast(missingPermissionMessage(action))

const EMPTY_FORM: GeneralForm = {
  name: '',
  email: '',
  vat: '',
  line1: '',
  line2: '',
  postalCode: '',
  city: '',
  country: '',
}

function GeneralForms({
  orgId,
  orgRef,
  orgName,
}: {
  orgId: string
  orgRef: string
  orgName: string
}) {
  const billing = useBilling(orgId)
  const save = usePutBillingAccount()
  const canSave = useCan(orgId, PERM.manageBilling)
  const canManageOrg = useCan(orgId, PERM.manageOrganisation)
  const organisation = useOrganisation(orgId)
  const setMcp = useSetOrganisationMcp()
  const account = billing.account
  const [form, setForm] = useState<GeneralForm>(() =>
    account
      ? {
          name: account.name,
          email: account.email,
          vat: account.vat_number ?? '',
          line1: account.address.line1,
          line2: account.address.line2 ?? '',
          postalCode: account.address.postal_code,
          city: account.address.city,
          country: account.address.country,
        }
      : EMPTY_FORM
  )

  const submit = () => {
    const required = [form.name, form.email, form.line1, form.postalCode, form.city, form.country]
    if (required.some((v) => !v.trim())) {
      toast('Legal entity, email and address are required')
      return
    }
    save.mutate(
      {
        orgId,
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          vat_number: form.vat.trim() || null,
          siren: account?.siren ?? null,
          address: {
            line1: form.line1.trim(),
            line2: form.line2.trim() || null,
            postal_code: form.postalCode.trim(),
            city: form.city.trim(),
            country: form.country.trim().toUpperCase(),
          },
        },
      },
      { onSuccess: () => toast('Saved'), onError: toastError }
    )
  }

  const applyMcp = (enabled: boolean) => setMcp.mutate({ orgId, enabled }, { onError: toastError })

  const changeMcp = (next: boolean) => {
    if (mcpToggleStep(next) === 'apply') {
      applyMcp(next)
      return
    }
    confirmDialog({
      title: MCP_OFF_TITLE,
      body: MCP_OFF_BODY,
      confirmLabel: 'Turn off',
      danger: true,
      onConfirm: () => applyMcp(next),
    })
  }

  return (
    <GeneralView
      mcp={{
        enabled: organisation.data?.mcpEnabled ?? false,
        disabled: mcpDisabled({
          allowed: canManageOrg,
          saving: setMcp.isPending,
          ready: organisation.data !== undefined,
        }),
        onChange: changeMcp,
      }}
      orgRef={orgRef}
      orgName={orgName}
      form={form}
      canSave={canSave}
      saving={save.isPending}
      onFormChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
      onSave={submit}
      onCopied={() => toast('Copied')}
    />
  )
}

export function GeneralPage() {
  const { orgId, orgRef, orgName } = useOrgPage('settings/general')
  const billing = useBilling(orgId)
  return (
    <QueryGate
      error={billing.error}
      ready={billing.account !== undefined}
      onRetry={billing.refetch}
    >
      <GeneralForms orgId={orgId} orgRef={orgRef} orgName={orgName} />
    </QueryGate>
  )
}

const MEMBER_SHEETS = ['invite']

export function MembersPage() {
  const { orgId, search, update } = useOrgPage('settings/members')
  const members = useOrgMembers(orgId)
  const invitations = useInvitations(orgId)
  const roles = useCustomRoles(orgId)
  const setRole = useSetMemberRole()
  const canInvite = useCan(orgId, PERM.inviteMembers)
  const canManage = useCan(orgId, PERM.manageMembers)
  const canKick = useCan(orgId, PERM.kickMembers)
  const openSheet = useOpenSheet()
  useSheetFromUrl(MEMBER_SHEETS)

  const error = members.error ?? invitations.error
  const page = paginate(members.data ?? [], pageNumber(search), pageSizeOf(search))

  return (
    <QueryGate
      error={error}
      ready={Boolean(members.data && invitations.data)}
      onRetry={members.refetch}
    >
      <MembersView
        members={page.rows}
        total={page.total}
        page={pageNumber(search)}
        pageSize={pageSizeOf(search)}
        invitations={invitations.data ?? []}
        roleChoices={roleChoices(roles.data ?? [], NO_ROLE)}
        canInvite={canInvite}
        canManageMembers={canManage}
        onInvite={() => openSheet('invite')}
        onRoleChange={(member, role) => {
          const target = roles.data?.find((r) => r.name === role)
          setRole.mutate(
            { orgId, userId: member.userId, roleIds: target ? [target.id] : [] },
            {
              onSuccess: () => toast(`${member.name} is now ${role}`),
              onError: toastError,
            }
          )
        }}
        menuFor={(member): MenuEntry[] => [
          { label: 'View activity', onSelect: () => go(orgPath(orgId, 'audit')) },
          {
            label: 'Resend welcome email',
            onSelect: () => toast('Resending the welcome email is not available yet'),
          },
          null,
          {
            label: 'Remove from organisation',
            danger: true,
            disabled: !canKick,
            onSelect: guarded(canKick, 'remove members', () =>
              confirmByKey(`rmmember:${member.userId}`)
            ),
          },
        ]}
        onResend={() => toast('Resending an invitation is not available yet')}
        onRevoke={(invitation) => confirmByKey(`revokeinv:${invitation.id}`)}
        onPageChange={(next) => update({ page: next })}
      />
    </QueryGate>
  )
}

const ROLE_SHEETS = ['neworole']

export function RolesPage() {
  const { orgId, search, update } = useOrgPage('settings/roles')
  const roles = useCustomRoles(orgId)
  const canManage = useCan(orgId, PERM.manageRoles)
  const openSheet = useOpenSheet()
  useSheetFromUrl(ROLE_SHEETS)

  const page = paginate(roles.data ?? [], pageNumber(search), pageSizeOf(search))

  return (
    <QueryGate error={roles.error} ready={Boolean(roles.data)} onRetry={roles.refetch}>
      <RolesView
        roles={page.rows}
        total={page.total}
        page={pageNumber(search)}
        pageSize={pageSizeOf(search)}
        canManage={canManage}
        onNewRole={() => openSheet('neworole')}
        menuFor={(role): MenuEntry[] => [
          {
            label: 'Duplicate',
            disabled: !canManage,
            onSelect: guarded(
              canManage,
              'manage roles',
              () =>
                void orgActions
                  .duplicateCustomRole(orgId, role)
                  .then(() => toast('Role duplicated'))
                  .catch(toastError)
            ),
          },
          null,
          {
            label: 'Delete role',
            danger: true,
            disabled: !canManage,
            onSelect: guarded(canManage, 'manage roles', () => confirmByKey(`delorole:${role.id}`)),
          },
        ]}
        onPageChange={(next) => update({ page: next })}
      />
    </QueryGate>
  )
}

const BILLING_SHEETS = ['plans']

export function BillingPage() {
  const { orgId } = useOrgPage('settings/billing')
  const billing = useBilling(orgId)
  const statements = useStatements(orgId)
  const deployments = useDeploymentsBilling(orgId)
  const members = useOrgMembers(orgId)
  const organisation = useOrganisation(orgId)
  const canManage = useCan(orgId, PERM.manageBilling)
  useSheetFromUrl(BILLING_SHEETS)

  const ready = Boolean(
    billing.data && members.data && statements.data && organisation.data && deployments.data
  )
  const error =
    billing.error ?? statements.error ?? deployments.error ?? members.error ?? organisation.error

  return (
    <QueryGate error={error} ready={ready} onRetry={billing.refetch}>
      {billing.data && members.data && statements.data && organisation.data && deployments.data ? (
        <BillingView
          billing={billing.data}
          deployments={deployments.data}
          seatsUsed={members.data.length}
          seatsMax={organisation.data.maxUsers}
          summary={statements.data.summary}
          invoices={statements.data.invoices}
          canManageBilling={canManage}
          onUpdateCard={() => openDialog(<UpdateCardDialog orgId={orgId} />)}
          onDownload={(invoice) => {
            const url = safeExternalUrl(invoice.url)
            if (url) window.open(url, '_blank', 'noopener,noreferrer')
          }}
        />
      ) : null}
    </QueryGate>
  )
}

export function UsagePage() {
  const { orgId } = useOrgPage('settings/usage')
  const deployments = useOrgDeployments(orgId)
  const series = useOrgUsageSeries(orgId, deployments.data ?? [])
  return (
    <QueryGate
      error={deployments.error}
      ready={Boolean(deployments.data)}
      onRetry={deployments.refetch}
    >
      {deployments.data ? (
        <UsageView deployments={deployments.data} points={series.points} totals={series.totals} />
      ) : null}
    </QueryGate>
  )
}

const CLOUD_SHEETS = ['cloud', 'cred']

export function CloudPage() {
  const { orgId, search, update } = useOrgPage('settings/cloud')
  const credentials = useCredentials(orgId)
  const providers = useCloudProviders()
  const canManage = useCan(orgId, PERM.manageOrganisation)
  const openSheet = useOpenSheet()
  useSheetFromUrl(CLOUD_SHEETS)

  const connectable = connectableProviders(providers.data ?? [])
  const rows = credentials.data ?? []
  const page = paginate(rows, pageNumber(search), pageSizeOf(search))
  const connectMenu: MenuEntry[] = PROVIDERS.map((p) => {
    const available = connectable.includes(p.key)
    const taken = rows.some((c) => c.provider === p.key)
    return {
      label: taken ? `${p.name} (connected)` : available ? p.name : `${p.name} (not available yet)`,
      disabled: !canManage || !available || taken,
      onSelect: guarded(canManage, 'manage cloud accounts', () => openSheet(`cloud:${p.key}`)),
    }
  })

  return (
    <QueryGate
      error={credentials.error}
      ready={Boolean(credentials.data)}
      onRetry={credentials.refetch}
    >
      <CloudView
        credentials={page.rows}
        total={page.total}
        page={pageNumber(search)}
        pageSize={pageSizeOf(search)}
        connectMenu={connectMenu}
        connectable={connectable}
        canManage={canManage}
        credentialMenu={(credential): MenuEntry[] => [
          { label: 'Details', onSelect: () => openSheet(`cred:${credential.id}`) },
          {
            label: 'Rotate keys',
            disabled: !canManage,
            onSelect: guarded(canManage, 'manage cloud accounts', () =>
              toast('Key rotation is not available yet')
            ),
          },
          null,
          {
            label: 'Remove',
            danger: true,
            disabled: !canManage,
            onSelect: guarded(canManage, 'manage cloud accounts', () =>
              confirmByKey(`rmcred:${credential.id}`)
            ),
          },
        ]}
        onManage={(credential) => openSheet(`cred:${credential.id}`)}
        onConnect={(provider) => openSheet(`cloud:${provider}`)}
        onPageChange={(next) => update({ page: next })}
      />
    </QueryGate>
  )
}

const TOKEN_SHEETS = ['newtoken']

export function TokensPage() {
  const { orgId, search, update } = useOrgPage('settings/tokens')
  const tokens = useApiTokens(orgId)
  const revoke = useRevokeApiToken()
  const canManage = useCan(orgId, PERM.manageMembers)
  const openSheet = useOpenSheet()
  useSheetFromUrl(TOKEN_SHEETS)

  const now = Date.now()
  const rows = (tokens.data ?? []).map((t) => toTokenRow(t, now))
  const page = paginate(rows, pageNumber(search), pageSizeOf(search))

  return (
    <QueryGate error={tokens.error} ready={Boolean(tokens.data)} onRetry={tokens.refetch}>
      <TokensView
        tokens={page.rows}
        total={page.total}
        page={pageNumber(search)}
        pageSize={pageSizeOf(search)}
        canManage={canManage}
        onCreate={guarded(canManage, 'manage API tokens', () => openSheet('newtoken'))}
        menuFor={(token): MenuEntry[] => [
          {
            label: 'Revoke',
            danger: true,
            disabled: !canManage,
            onSelect: guarded(canManage, 'manage API tokens', () =>
              confirmDialog({
                title: `Revoke ${token.name}?`,
                body: 'Scripts using it get 401 errors from now on.',
                confirmLabel: 'Revoke token',
                danger: true,
                onConfirm: () =>
                  revoke.mutate(
                    { orgId, tokenId: token.id },
                    {
                      onSuccess: () => toast(`${token.name} revoked`),
                      onError: toastError,
                    }
                  ),
              })
            ),
          },
        ]}
        onPageChange={(next) => update({ page: next })}
      />
    </QueryGate>
  )
}

export function DangerPage() {
  const { orgId, orgName } = useOrgPage('settings/danger')
  const deployments = useOrgDeployments(orgId)

  return (
    <QueryGate
      error={deployments.error}
      ready={Boolean(deployments.data)}
      onRetry={deployments.refetch}
    >
      <DangerView orgName={orgName} deploymentCount={deployments.data?.length ?? 0} />
    </QueryGate>
  )
}
