import { closeLayer, registerAction, registerSheet } from '@/components/mockup/layer'
import { currentRoute, go, isSpaceRoute, realmPath, withSearch } from '@/lib/nav'

import {
  CedarSheet,
  ConnectAgentSheet,
  EditPolicySheet,
  NewPolicySheet,
  RotateAgentSheet,
} from './pages/feature/sheets/agent-sheets'
import { ChangeServerSheet, RegisterServerSheet } from './pages/feature/sheets/server-sheets'
import { NewOrganisationSheet, OrganisationSheet } from './pages/feature/sheets/organisation-sheets'
import { NewRoleSheet, RoleSheet } from './pages/feature/sheets/role-sheets'
import { NewRealmSheet } from './pages/feature/sheets/realm-sheet'
import { ImportCsvSheet, NewUserSheet, UserSheet } from './pages/feature/sheets/user-sheets'
import {
  DeliverySheet,
  EndpointSheet,
  NewEndpointSheet,
} from './pages/feature/sheets/webhook-sheets'

registerSheet('newrealm', () => <NewRealmSheet />)
registerSheet('neworg', () => <NewOrganisationSheet />)
registerSheet('org', (id) => <OrganisationSheet id={id} />)
registerSheet('newrole', () => <NewRoleSheet />)
registerSheet('role', (id) => <RoleSheet id={id} />)
registerSheet('newuser', () => <NewUserSheet />)
registerSheet('importcsv', () => <ImportCsvSheet />)
registerSheet('user', (id) => <UserSheet id={id} />)
registerSheet('newpolicy', (agent) => <NewPolicySheet agent={agent} />)
registerSheet('editpolicy', (id) => <EditPolicySheet id={id} />)
registerSheet('cedar', (id) => <CedarSheet id={id} />)
registerSheet('connectagent', () => <ConnectAgentSheet />)
registerSheet('rotateagent', (id) => <RotateAgentSheet clientId={id} />)
registerSheet('registerserver', () => <RegisterServerSheet />)
registerSheet('server', (id) => <ChangeServerSheet id={id} />)
registerSheet('newhook', () => <NewEndpointSheet />)
registerSheet('hook', (id) => <EndpointSheet id={id} />)
registerSheet('del', (id) => <DeliverySheet id={id} />)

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
