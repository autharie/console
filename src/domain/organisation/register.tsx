import { currentOrgId, orgActions } from '@/api/organisation.api'
import {
  closeLayer,
  openDialog,
  registerAction,
  registerConfirm,
  registerSheet,
  toast,
} from '@/components/mockup/layer'

import { deleteBody } from './adapters/role'
import { isOutdated } from './lib/org-math'
import { toastError } from './pages/feature/toast-error'
import { upgradeDeployments } from '@/api/organisation.api'
import { isProviderKey } from './data/providers'
import { AuditSheet } from './pages/feature/sheets/audit-sheet'
import { CardSheet, PlansSheet } from './pages/feature/sheets/billing-sheets'
import { CloudSheet, CredentialSheet } from './pages/feature/sheets/cloud-sheets'
import { InviteSheet } from './pages/feature/sheets/invite-sheet'
import {
  CreateOrganisationDialog,
  NewOrganisationSheet,
} from './pages/feature/sheets/organisation-forms'
import { NewRoleSheet } from './pages/feature/sheets/role-sheet'
import { NewTokenSheet } from './pages/feature/sheets/token-sheet'

registerSheet('invite', () => <InviteSheet />)
registerSheet('neworole', () => <NewRoleSheet />)
registerSheet('newtoken', () => <NewTokenSheet />)
registerSheet('cloud', (key) => (isProviderKey(key) ? <CloudSheet provider={key} /> : null))
registerSheet('cred', (id) => <CredentialSheet id={id} />)
registerSheet('plans', () => <PlansSheet />)
registerSheet('card', () => <CardSheet />)
registerSheet('audit', (id) => <AuditSheet id={id} />)
registerSheet('neworg', () => <NewOrganisationSheet />)

registerAction('orgmodal', () => openDialog(<CreateOrganisationDialog />))

registerAction('rotcred', () => {
  toast('Key rotation is not available yet')
})

registerAction('duporole', (id) => {
  const orgId = currentOrgId()
  const role = orgActions.peekRole(orgId, id)
  if (!role) return
  void orgActions
    .duplicateCustomRole(orgId, role)
    .then(() => toast('Role duplicated'))
    .catch(toastError)
})

registerAction('canceltransfer', () => {
  void orgActions.setTransfer(currentOrgId(), null).then(() => toast('Transfer cancelled'))
})

registerConfirm('revokeinv', (id) => {
  const orgId = currentOrgId()
  const invitation = orgActions.peekInvitation(orgId, id)
  if (!invitation) return null
  return {
    title: 'Revoke this invitation?',
    body: `The link sent to ${invitation.email} stops working.`,
    confirmLabel: 'Revoke',
    danger: true,
    onConfirm: () => {
      void orgActions
        .revokeInvitation(orgId, id)
        .then(() => toast('Invitation revoked'))
        .catch(toastError)
    },
  }
})

registerConfirm('rmmember', (userId) => {
  const orgId = currentOrgId()
  const member = orgActions.peekMember(orgId, userId)
  if (!member) return null
  return {
    title: `Remove ${member.name}?`,
    body: 'They lose access to this organisation right away. Their past actions stay in the audit log.',
    confirmLabel: 'Remove member',
    danger: true,
    onConfirm: () => {
      void orgActions
        .removeMember(orgId, userId)
        .then(() => toast(`${member.name} removed`))
        .catch(toastError)
    },
  }
})

registerConfirm('revoketoken', (id) => {
  const orgId = currentOrgId()
  const token = orgActions.peekToken(orgId, id)
  if (!token) return null
  return {
    title: `Revoke ${token.name}?`,
    body: 'Scripts using it get 401 errors from now on.',
    confirmLabel: 'Revoke token',
    danger: true,
    onConfirm: () => {
      void orgActions.revokeToken(orgId, id).then(() => toast(`${token.name} revoked`))
    },
  }
})

registerConfirm('rmcred', (id) => {
  const orgId = currentOrgId()
  const credential = orgActions.peekCredential(orgId, id)
  if (!credential) return null
  return {
    title: `Remove ${credential.name}?`,
    body: 'You cannot create new deployments on this cloud afterwards. A cloud that a deployment uses cannot be removed.',
    confirmLabel: 'Remove',
    danger: true,
    onConfirm: () => {
      void orgActions
        .removeCredential(orgId, id)
        .then(() => {
          closeLayer()
          toast(`${credential.name} removed`)
        })
        .catch(toastError)
    },
  }
})

registerConfirm('delorole', (id) => {
  const orgId = currentOrgId()
  const role = orgActions.peekRole(orgId, id)
  if (!role) return null
  return {
    title: `Delete ${role.name}?`,
    body: deleteBody(role.members),
    confirmLabel: 'Delete role',
    danger: true,
    onConfirm: () => {
      if (role.members) {
        toast(deleteBody(role.members))
        return
      }
      void orgActions
        .deleteCustomRole(orgId, id)
        .then(() => toast('Role deleted'))
        .catch(toastError)
    },
  }
})

registerConfirm('upgradeall', () => {
  const orgId = currentOrgId()
  const latest = orgActions.peekLatestVersion()
  if (!latest) return null
  const targets = orgActions
    .peekDeployments(orgId)
    .filter((d) => d.status === 'ok' && isOutdated(d, latest))
  if (!targets.length) return null
  const count = `${targets.length} deployment${targets.length === 1 ? '' : 's'}`
  return {
    title: `Upgrade ${count} to ${latest}?`,
    body: 'Each one starts upgrading now. A deployment that is still settling refuses the upgrade.',
    confirmLabel: 'Start upgrades',
    onConfirm: () => {
      void upgradeDeployments(orgId, targets, latest).then((results) => {
        const failed = results.filter((r) => r.message)
        const started = results.length - failed.length
        if (started) toast(`Upgrade started on ${started} deployment${started === 1 ? '' : 's'}`)
        failed.forEach((r) => toast(`${r.name}: ${r.message}`))
      })
    },
  }
})

registerConfirm('transfer', (name) => ({
  title: `Transfer ownership to ${name}?`,
  body: `${name} becomes the owner and you become an Admin, once ${name} accepts by email within 48 hours.`,
  confirmLabel: 'Send request',
  danger: true,
  onConfirm: () => {
    void orgActions.setTransfer(currentOrgId(), name).then(() => toast(`Request sent to ${name}`))
  },
}))
