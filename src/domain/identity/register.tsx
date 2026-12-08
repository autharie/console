import { peek } from '@/api/mock/identity.db'
import { addDefaultRole, deleteRole, removeDefaultRole } from '@/api/identity.api'
import {
  closeLayer,
  registerAction,
  registerConfirm,
  registerSheet,
  toast,
} from '@/components/mockup/layer'
import { currentRoute, go, isSpaceRoute, realmPath, withSearch } from '@/lib/nav'
import { fmt } from '@/lib/seeded'

import { ApplicationSheet } from './pages/feature/sheets/application-sheets'
import {
  CedarSheet,
  ConnectAgentSheet,
  EditPolicySheet,
  NewPolicySheet,
  RotateAgentSheet,
} from './pages/feature/sheets/agent-sheets'
import { ChangeServerSheet, RegisterServerSheet } from './pages/feature/sheets/server-sheets'
import { NewRoleSheet, RoleSheet } from './pages/feature/sheets/org-role-sheets'
import { NewRealmSheet } from './pages/feature/sheets/realm-sheet'
import { ImportCsvSheet, NewUserSheet, UserSheet } from './pages/feature/sheets/user-sheets'
import {
  DeliverySheet,
  EndpointSheet,
  NewEndpointSheet,
} from './pages/feature/sheets/webhook-sheets'

registerSheet('newrealm', () => <NewRealmSheet />)
registerSheet('app', (id) => <ApplicationSheet id={id} />)
registerSheet('newuser', () => <NewUserSheet />)
registerSheet('importcsv', () => <ImportCsvSheet />)
registerSheet('user', (id) => <UserSheet id={id} />)
registerSheet('newrole', () => <NewRoleSheet />)
registerSheet('role', (id) => <RoleSheet id={id} />)
registerSheet('newpolicy', () => <NewPolicySheet />)
registerSheet('editpolicy', (id) => <EditPolicySheet id={id} />)
registerSheet('cedar', (id) => <CedarSheet id={id} />)
registerSheet('connectagent', () => <ConnectAgentSheet />)
registerSheet('rotateagent', (id) => <RotateAgentSheet clientId={id} />)
registerSheet('registerserver', () => <RegisterServerSheet />)
registerSheet('server', (id) => <ChangeServerSheet id={id} />)
registerSheet('newhook', () => <NewEndpointSheet />)
registerSheet('hook', (id) => <EndpointSheet id={id} />)
registerSheet('del', (id) => <DeliverySheet id={id} />)

registerConfirm('delrole', (id) => {
  const role = peek.role(id)
  if (!role) return null
  return {
    title: `Delete role ${role.name}?`,
    body: `${fmt(role.users)} users lose it. Applications checking for it will deny them.`,
    typeToConfirm: role.name,
    confirmLabel: 'Delete role',
    danger: true,
    onConfirm: async () => {
      await deleteRole(id)
      closeLayer()
      toast(`Role ${role.name} deleted`)
    },
  }
})

registerAction('adddef', async (name) => {
  await addDefaultRole(name)
  toast(`${name} is now given to every new user`)
})

registerAction('rmdef', async (name) => {
  await removeDefaultRole(name)
  toast(`${name} is no longer a default role`)
})

registerAction('hookdel', (id) => {
  const route = currentRoute()
  if (!isSpaceRoute(route)) return
  closeLayer()
  go(
    withSearch(realmPath(route.orgId, route.deploymentId, route.realmId, 'webhooks/deliveries'), {
      endpoint: id,
    })
  )
})
