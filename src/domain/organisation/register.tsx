import { orgActions } from '@/api/organisation.api'
import {
  closeLayer,
  openDialog,
  registerAction,
  registerConfirm,
  registerSheet,
  toast,
} from '@/components/mockup/layer'
import { MEMBERS } from '@/domain/shared/data/members'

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

registerAction('rotcred', (id) => {
  void orgActions.rotateCredential(id).then(() => toast('Keys rotated, the old ones are revoked'))
})

registerAction('duporole', (id) => {
  void orgActions.duplicateCustomRole(id).then(() => toast('Role duplicated'))
})

registerAction('canceltransfer', () => {
  void orgActions.setTransfer(null).then(() => toast('Transfer cancelled'))
})

registerConfirm('revokeinv', (id) => {
  const invitation = orgActions.peekInvitation(id)
  if (!invitation) return null
  return {
    title: 'Revoke this invitation?',
    body: `The link sent to ${invitation.email} stops working.`,
    confirmLabel: 'Revoke',
    danger: true,
    onConfirm: () => {
      void orgActions.revokeInvitation(id).then(() => toast('Invitation revoked'))
    },
  }
})

registerConfirm('rmmember', (email) => {
  const member = MEMBERS.find((m) => m.email === email)
  if (!member) return null
  return {
    title: `Remove ${member.name}?`,
    body: 'They lose access to Acme Santé right away. Their past actions stay in the audit log.',
    confirmLabel: 'Remove member',
    danger: true,
    onConfirm: () => {
      void orgActions.removeMember(email).then(() => toast(`${member.name} removed`))
    },
  }
})

registerConfirm('revoketoken', (id) => {
  const token = orgActions.peekToken(id)
  if (!token) return null
  return {
    title: `Revoke ${token.name}?`,
    body: 'Scripts using it get 401 errors from now on.',
    confirmLabel: 'Revoke token',
    danger: true,
    onConfirm: () => {
      void orgActions.revokeToken(id).then(() => toast(`${token.name} revoked`))
    },
  }
})

registerConfirm('rmcred', (id) => {
  const credential = orgActions.peekCredential(id)
  if (!credential) return null
  return {
    title: `Remove ${credential.name}?`,
    body: 'Deployments already running there keep running. You cannot create new ones on this cloud.',
    confirmLabel: 'Remove',
    danger: true,
    onConfirm: () => {
      void orgActions.removeCredential(id).then(() => {
        closeLayer()
        toast(`${credential.name} removed`)
      })
    },
  }
})

registerConfirm('delorole', (id) => {
  const role = orgActions.peekCustomRole(id)
  if (!role) return null
  return {
    title: `Delete ${role.name}?`,
    body: 'Nobody has this role yet, so nothing else changes.',
    confirmLabel: 'Delete role',
    danger: true,
    onConfirm: () => {
      void orgActions.deleteCustomRole(id).then(() => toast('Role deleted'))
    },
  }
})

registerConfirm('upgradeall', () => ({
  title: 'Upgrade 2 deployments to 0.9.2?',
  body: 'Each one upgrades in its own maintenance window. No downtime.',
  confirmLabel: 'Queue upgrades',
  onConfirm: () => toast("Queued in each deployment's maintenance window"),
}))

registerConfirm('transfer', (name) => ({
  title: `Transfer ownership to ${name}?`,
  body: `${name} becomes the owner and you become an Admin, once ${name} accepts by email within 48 hours.`,
  confirmLabel: 'Send request',
  danger: true,
  onConfirm: () => {
    void orgActions.setTransfer(name).then(() => toast(`Request sent to ${name}`))
  },
}))
