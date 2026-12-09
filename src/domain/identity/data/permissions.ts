export type PermissionEntry = { key: string; label: string; description: string }

export type PermissionGroup = {
  key: string
  label: string
  permissions: readonly PermissionEntry[]
}

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    key: 'user_management',
    label: 'User Management',
    permissions: [
      {
        key: 'manage_users',
        label: 'Manage Users',
        description: 'Create, edit and delete accounts, and reset their credentials.',
      },
      {
        key: 'delete_users',
        label: 'Delete Users',
        description: 'Delete accounts, without the right to create or edit them.',
      },
      {
        key: 'view_users',
        label: 'View Users',
        description: 'Read accounts and their attributes.',
      },
      { key: 'query_users', label: 'Query Users', description: 'List and search across accounts.' },
    ],
  },
  {
    key: 'client_management',
    label: 'Client Management',
    permissions: [
      {
        key: 'create_client',
        label: 'Create Client',
        description: 'Register a new client in the realm.',
      },
      {
        key: 'manage_clients',
        label: 'Manage Clients',
        description: 'Edit and delete existing clients.',
      },
      { key: 'view_clients', label: 'View Clients', description: 'Read client configuration.' },
      {
        key: 'query_clients',
        label: 'Query Clients',
        description: 'List and search across clients.',
      },
    ],
  },
  {
    key: 'role_authorization',
    label: 'Role & Authorization',
    permissions: [
      {
        key: 'manage_roles',
        label: 'Manage Roles',
        description: 'Create, edit and delete roles and their permissions.',
      },
      { key: 'view_roles', label: 'View Roles', description: 'Read roles and what they grant.' },
      {
        key: 'manage_authorization',
        label: 'Manage Authorization',
        description: 'Edit the authorization policies of the realm.',
      },
      {
        key: 'view_authorization',
        label: 'View Authorization',
        description: 'Read the authorization policies of the realm.',
      },
      {
        key: 'evaluate_authorization',
        label: 'Evaluate Authorization',
        description: 'Ask the realm for access decisions, as an application enforcing them does.',
      },
    ],
  },
  {
    key: 'realm_management',
    label: 'Realm Management',
    permissions: [
      {
        key: 'manage_realm',
        label: 'Manage Realm',
        description: 'Edit realm settings, tokens and login policy.',
      },
      { key: 'view_realm', label: 'View Realm', description: 'Read realm settings.' },
      {
        key: 'query_realms',
        label: 'Query Realms',
        description: 'List the realms the account can reach.',
      },
    ],
  },
  {
    key: 'identity_providers',
    label: 'Identity Providers',
    permissions: [
      {
        key: 'manage_identity_providers',
        label: 'Manage Identity Providers',
        description: 'Declare, edit and remove federated providers.',
      },
      {
        key: 'view_identity_providers',
        label: 'View Identity Providers',
        description: 'Read the configuration of federated providers.',
      },
    ],
  },
  {
    key: 'events_audit',
    label: 'Events & Audit',
    permissions: [
      {
        key: 'manage_events',
        label: 'Manage Events',
        description: 'Configure event capture and retention.',
      },
      { key: 'view_events', label: 'View Events', description: 'Read the security event trail.' },
    ],
  },
  {
    key: 'groups',
    label: 'Groups',
    permissions: [
      { key: 'query_groups', label: 'Query Groups', description: 'List and search across groups.' },
    ],
  },
  {
    key: 'client_scopes',
    label: 'Client Scopes',
    permissions: [
      {
        key: 'manage_client_scopes',
        label: 'Manage Client Scopes',
        description: 'Create, edit and delete scopes and their protocol mappers.',
      },
      {
        key: 'view_client_scopes',
        label: 'View Client Scopes',
        description: 'Read scopes and the claims they add to a token.',
      },
      {
        key: 'query_client_scopes',
        label: 'Query Client Scopes',
        description: 'List and search across scopes.',
      },
    ],
  },
  {
    key: 'webhooks',
    label: 'Webhooks',
    permissions: [
      {
        key: 'manage_webhooks',
        label: 'Manage Webhooks',
        description: 'Declare endpoints and choose the events they receive.',
      },
      {
        key: 'view_webhooks',
        label: 'View Webhooks',
        description: 'Read endpoint configuration, secrets excluded.',
      },
      {
        key: 'query_webhooks',
        label: 'Query Webhooks',
        description: 'List and search across endpoints.',
      },
    ],
  },
  {
    key: 'email_templates',
    label: 'Email Templates',
    permissions: [
      {
        key: 'manage_email_templates',
        label: 'Manage Email Templates',
        description: 'Edit the emails the realm sends and choose which one is used.',
      },
      {
        key: 'view_email_templates',
        label: 'View Email Templates',
        description: 'Read the emails the realm sends.',
      },
    ],
  },
  {
    key: 'organizations',
    label: 'Organizations',
    permissions: [
      {
        key: 'manage_organizations',
        label: 'Manage Organizations',
        description: 'Create, edit and delete organizations, and manage their members.',
      },
      {
        key: 'view_organizations',
        label: 'View Organizations',
        description: 'Read organizations and their members.',
      },
    ],
  },
]

export const ALL_PERMISSIONS: readonly string[] = PERMISSION_GROUPS.flatMap((group) =>
  group.permissions.map((permission) => permission.key)
)

const LABELS = new Map(
  PERMISSION_GROUPS.flatMap((group) =>
    group.permissions.map((permission) => [permission.key, permission.label] as const)
  )
)

export const permissionLabel = (key: string): string => LABELS.get(key) ?? key

export const isKnownPermission = (key: string): boolean => LABELS.has(key)
