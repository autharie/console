import {
  createOrg,
  createRole,
  requestSso,
  saveOrg,
  saveRole,
  useIdentityOrgs,
  useIdentityRoles,
} from '@/api/identity.api'
import {
  Box,
  Callout,
  CopyButton,
  DataTable,
  EmptyState,
  RowList,
  SectionTitle,
} from '@/components/mockup'
import { closeLayer, confirmByKey, openSheetByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import { isDomain, isRoleName, plural, slug } from '../../../lib/text'
import type { SsoState } from '../../../types'
import { ChipPicker, CodeKey, Mono, OptionCards, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

const SSO_OPTIONS = [
  { value: 'none', label: 'None', hint: 'Realm sign-in methods' },
  { value: 'SAML', label: 'SAML', hint: 'Azure AD, Okta, ADFS' },
  { value: 'OIDC', label: 'OIDC', hint: 'Google Workspace, others' },
] as const

type SsoChoice = (typeof SSO_OPTIONS)[number]['value']

export function NewOrgSheet() {
  const { values, set, errors, setErrors } = useFields({
    name: '',
    domain: '',
    sso: 'none' as SsoChoice,
  })

  const submit = async () => {
    const found = checkRules([
      { key: 'name', value: values.name, message: 'Give the organisation a name' },
      {
        key: 'domain',
        value: values.domain,
        message: 'Enter a domain like clinique-sud.fr',
        test: isDomain,
      },
    ])
    if (reportErrors(found, setErrors)) return
    const org = await createOrg({
      name: values.name,
      domain: values.domain,
      sso: values.sso === 'none' ? '' : 'pending',
    })
    openSheetByKey(`iorg:${org.id}`)
    toast(`${org.name} created`)
  }

  return (
    <SheetShell
      sheetKey='newiorg'
      title='New organisation'
      footer={<SubmitFooter label='Create organisation' onSubmit={submit} />}
    >
      <TextField
        label='Name'
        placeholder='Clinique Sud'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Email domain'
        placeholder='clinique-sud.fr'
        hint='People signing up with this domain join the organisation.'
        value={values.domain}
        error={errors.domain}
        onChange={(v) => set('domain', v)}
      />
      <OptionCards
        label='Single sign-on'
        value={values.sso}
        options={SSO_OPTIONS}
        onChange={(v) => set('sso', v)}
      />
    </SheetShell>
  )
}

const SAMPLE_MEMBERS = [
  { login: 'a.leclerc', role: 'admin' },
  { login: 'j.martin', role: 'practitioner' },
  { login: 's.roy', role: 'practitioner' },
]

function SsoBlock({
  sso,
  domain,
  name,
  onSetup,
}: {
  sso: SsoState
  domain: string
  name: string
  onSetup: () => void
}) {
  if (sso && sso !== 'pending') {
    const url = `https://login.${domain}/${sso === 'SAML' ? 'saml/metadata' : 'oidc'}`
    return (
      <Box>
        <RowList
          rows={[
            { label: 'Protocol', value: sso },
            {
              label: sso === 'SAML' ? 'Metadata URL' : 'Issuer',
              value: <CopyButton value={url} strong onCopied={() => toast('Copied')} />,
            },
            { label: 'Last SSO sign-in', value: 'Today 09:31' },
          ]}
        />
      </Box>
    )
  }
  if (sso === 'pending') {
    return (
      <Callout
        tone='wa'
        icon='tri'
        actions={
          <CopyButton
            value={`https://auth.acme-sante.fr/sso-setup/${slug(name)}`}
            label='Copy setup link'
            onCopied={() => toast('Copied')}
          />
        }
      >
        Waiting for the customer's IT team. Send them the setup link.
      </Callout>
    )
  }
  return (
    <Box>
      <EmptyState>
        Members use the realm's sign-in methods.{' '}
        <Button size='sm' onClick={onSetup}>
          Set up single sign-on
        </Button>
      </EmptyState>
    </Box>
  )
}

export function OrganisationSheet({ id }: { id: string }) {
  const orgs = useIdentityOrgs().data
  const org = orgs?.find((o) => o.id === id)
  if (!org) return null
  return <OrganisationForm key={org.id} id={id} />
}

function OrganisationForm({ id }: { id: string }) {
  const org = useIdentityOrgs().data?.find((o) => o.id === id)
  const { values, set, errors, setErrors } = useFields({
    name: org?.name ?? '',
    domain: org?.domain ?? '',
  })
  if (!org) return null
  const members = SAMPLE_MEMBERS.slice(0, Math.min(3, org.members))

  const submit = async () => {
    const found = checkRules([
      { key: 'name', value: values.name, message: 'Give the organisation a name' },
    ])
    if (reportErrors(found, setErrors)) return
    await saveOrg(id, { name: values.name.trim(), domain: values.domain.trim() })
    closeLayer()
    toast('Organisation saved')
  }

  return (
    <SheetShell
      sheetKey={`iorg:${id}`}
      title={org.name}
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          left={
            <Button variant='outlineDanger' onClick={() => confirmByKey(`deliorg:${id}`)}>
              Delete
            </Button>
          }
        />
      }
    >
      <TextField
        label='Name'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField label='Email domain' value={values.domain} onChange={(v) => set('domain', v)} />
      <SectionTitle title='Single sign-on' />
      <SsoBlock
        sso={org.sso}
        domain={org.domain}
        name={org.name}
        onSetup={async () => {
          await requestSso(id)
          toast('Setup link created. Send it to their IT team.')
        }}
      />
      <SectionTitle
        title='Members'
        description={`${fmt(org.members)} ${plural(org.members, 'member', 'members')}`}
      />
      {members.length ? (
        <Box>
          <DataTable
            dense
            rows={members}
            rowKey={(m) => m.login}
            columns={[
              { key: 'member', header: 'Member', cell: (m) => `${m.login}@${org.domain}` },
              { key: 'role', header: 'Role', cell: (m) => <CodeKey>{m.role}</CodeKey> },
            ]}
          />
        </Box>
      ) : (
        <Box>
          <EmptyState>
            No member yet. People join when they sign up with an @{org.domain} address.
          </EmptyState>
        </Box>
      )}
    </SheetShell>
  )
}

export function NewRoleSheet() {
  const roles = useIdentityRoles().data
  const { values, set, errors, setErrors } = useFields({
    name: '',
    description: '',
    includes: [] as string[],
  })

  const submit = async () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits, dashes and underscores',
        test: isRoleName,
      },
    ])
    if (reportErrors(found, setErrors)) return
    const name = values.name.trim()
    if (roles?.some((r) => r.name === name)) {
      setErrors({ name: 'This role already exists' })
      return
    }
    await createRole({ name, description: values.description, includes: values.includes })
    closeLayer()
    toast(`Role ${name} created`)
  }

  return (
    <SheetShell
      sheetKey='newrole'
      title='New role'
      footer={<SubmitFooter label='Create role' onSubmit={submit} />}
    >
      <TextField
        label='Name'
        placeholder='pharmacist'
        hint='Appears in tokens. Lowercase letters, digits, dashes and underscores.'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Description'
        placeholder='What this role lets someone do'
        value={values.description}
        onChange={(v) => set('description', v)}
      />
      <ChipPicker
        label='Includes'
        options={(roles ?? []).map((r) => r.name)}
        value={values.includes}
        hint='Users with this role also get the roles you pick here.'
        onChange={(v) => set('includes', v)}
      />
    </SheetShell>
  )
}

export function RoleSheet({ id }: { id: string }) {
  const role = useIdentityRoles().data?.find((r) => r.id === id)
  if (!role) return null
  return <RoleForm key={role.id} id={id} />
}

function RoleForm({ id }: { id: string }) {
  const roles = useIdentityRoles().data
  const role = roles?.find((r) => r.id === id)
  const { values, set } = useFields({
    description: role?.description ?? '',
    includes: role ? [...role.includes] : [],
  })
  if (!role) return null

  const submit = async () => {
    await saveRole(id, values.description, values.includes)
    closeLayer()
    toast('Role saved')
  }

  return (
    <SheetShell
      sheetKey={`role:${id}`}
      title={<CodeKey>{role.name}</CodeKey>}
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          left={
            <Button variant='outlineDanger' onClick={() => confirmByKey(`delrole:${id}`)}>
              Delete
            </Button>
          }
        />
      }
    >
      <Box>
        <RowList
          rows={[
            { label: 'Users', value: fmt(role.users) },
            { label: 'Used by', value: role.usedBy },
            { label: 'In tokens as', value: <Mono>realm_access.roles</Mono> },
          ]}
        />
      </Box>
      <div className='mt-6' />
      <TextField
        label='Description'
        value={values.description}
        onChange={(v) => set('description', v)}
      />
      <ChipPicker
        label='Includes'
        options={(roles ?? []).filter((r) => r.name !== role.name).map((r) => r.name)}
        value={values.includes}
        hint='Users with this role also get these.'
        onChange={(v) => set('includes', v)}
      />
    </SheetShell>
  )
}
