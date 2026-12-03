import { useRef, useState } from 'react'

import {
  createUser,
  importUsers,
  setUserStatus,
  useIdentityRoles,
  useIdentityUsers,
} from '@/api/identity.api'
import {
  Box,
  DataTable,
  Icon,
  RowList,
  SectionTitle,
  StatusDot,
  Tag,
  CopyButton,
} from '@/components/mockup'
import { closeLayer, confirmByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { IMPORT_COLUMNS, IMPORT_FIELDS, IMPORT_SAMPLE } from '../../../data/constants'
import { isEmail } from '../../../lib/text'
import { userDisplayId } from '../../../lib/users'
import {
  ChipPicker,
  CodeKey,
  FieldRow,
  Mono,
  Muted,
  Spacer,
  SwitchBox,
  SwitchRow,
  TextField,
} from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'
import { parseUsers } from '../search'
import { useOnPage, useSearchState } from '../url'

function useResetUserList() {
  const [, update] = useSearchState(parseUsers)
  const onUsers = useOnPage('users')
  return () => {
    if (onUsers) update({ filter: undefined, page: undefined })
  }
}

export function NewUserSheet() {
  const roles = useIdentityRoles().data
  const resetList = useResetUserList()
  const { values, set, errors, setErrors } = useFields({
    email: '',
    first: '',
    last: '',
    roles: ['patient'],
    invite: true,
  })

  const submit = async () => {
    const found = checkRules([
      { key: 'email', value: values.email, message: 'Enter a valid email', test: isEmail },
    ])
    if (reportErrors(found, setErrors)) return
    const user = await createUser(values)
    resetList()
    closeLayer()
    toast(values.invite ? `Invitation sent to ${user.email}` : `${user.name} created`)
  }

  return (
    <SheetShell
      sheetKey='newuser'
      title='Create user'
      footer={<SubmitFooter label='Create user' onSubmit={submit} />}
    >
      <TextField
        label='Email'
        type='email'
        placeholder='name@example.com'
        value={values.email}
        error={errors.email}
        onChange={(v) => set('email', v)}
      />
      <FieldRow>
        <TextField label='First name' value={values.first} onChange={(v) => set('first', v)} />
        <TextField label='Last name' value={values.last} onChange={(v) => set('last', v)} />
      </FieldRow>
      <ChipPicker
        label='Roles'
        options={(roles ?? []).map((r) => r.name)}
        value={values.roles}
        hint='Default roles are pre-selected.'
        onChange={(v) => set('roles', v)}
      />
      <SwitchBox>
        <SwitchRow
          label='Send an invitation email'
          sub='The user picks a password or a passkey from the link.'
          checked={values.invite}
          onChange={(v) => set('invite', v)}
        />
      </SwitchBox>
    </SheetShell>
  )
}

export function ImportCsvSheet() {
  const resetList = useResetUserList()
  const [file, setFile] = useState('')
  const [invite, setInvite] = useState(true)
  const [mapping, setMapping] = useState(IMPORT_COLUMNS.map((c) => c.field))
  const input = useRef<HTMLInputElement>(null)

  const pick = (files: FileList | null) => {
    const chosen = files?.[0]
    if (chosen) setFile(chosen.name)
  }

  const submit = async () => {
    if (!file) {
      toast('Choose a CSV file first')
      return
    }
    await importUsers(IMPORT_SAMPLE, invite)
    resetList()
    closeLayer()
    toast('3 users imported')
  }

  const picker = (
    <input ref={input} type='file' accept='.csv' hidden onChange={(e) => pick(e.target.files)} />
  )

  return (
    <SheetShell
      sheetKey='importcsv'
      title='Import users'
      footer={<SubmitFooter label='Import 3 users' onSubmit={submit} />}
    >
      {file ? (
        <>
          <div className='flex items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3 text-[13px] text-muted-foreground'>
            <span className='grid size-9 place-items-center rounded-lg bg-ok text-[11px] font-medium text-background'>
              CSV
            </span>
            <span>
              {file}
              <br />
              <span className='text-subtle'>3 rows · 4 columns</span>
            </span>
            <Spacer />
            <Button size='sm' onClick={() => input.current?.click()}>
              Change
            </Button>
            {picker}
          </div>
          <SectionTitle title='Map columns' description='Each CSV column goes to a user field.' />
          <Box>
            <DataTable
              dense
              rows={IMPORT_COLUMNS}
              rowKey={(c) => c.column}
              columns={[
                { key: 'column', header: 'CSV column', cell: (c) => <Mono>{c.column}</Mono> },
                {
                  key: 'example',
                  header: 'Example',
                  hideOnMobile: true,
                  cell: (c) => <Muted>{c.example}</Muted>,
                },
                {
                  key: 'field',
                  header: 'Field',
                  cell: (c) => {
                    const index = IMPORT_COLUMNS.indexOf(c)
                    return (
                      <div className='w-[140px]'>
                        <Select
                          value={mapping[index]}
                          onValueChange={(v) =>
                            setMapping((prev) => prev.map((m, i) => (i === index ? v : m)))
                          }
                        >
                          <SelectTrigger aria-label={`Field for ${c.column}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {IMPORT_FIELDS.map((f) => (
                              <SelectItem key={f} value={f}>
                                {f}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  },
                },
              ]}
            />
          </Box>
          <div className='mt-6'>
            <SwitchBox>
              <SwitchRow
                label='Send invitation emails'
                sub='Otherwise users reset their password on first sign-in.'
                checked={invite}
                onChange={setInvite}
              />
            </SwitchBox>
          </div>
        </>
      ) : (
        <>
          <label className='flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-lg border border-dashed border-border-strong px-4 py-9 text-center text-[13px] text-muted-foreground hover:border-brand hover:bg-brand-soft'>
            {picker}
            <Icon name='up' className='size-6 text-subtle' />
            <span>
              <b className='font-medium'>Choose a CSV file</b>
              <br />
              <span className='text-subtle'>
                One user per line, with a header row. Up to 50,000 rows.
              </span>
            </span>
          </label>
          <p className='m-0 mt-3 text-[13px] text-subtle'>
            No file at hand?{' '}
            <Button size='sm' variant='ghost' onClick={() => setFile('users-sample.csv')}>
              Use the sample file
            </Button>
          </p>
        </>
      )}
    </SheetShell>
  )
}

export function UserSheet({ id }: { id: string }) {
  const users = useIdentityUsers().data
  const user = users?.find((u) => u.id === id)
  if (!user) return null
  const disabled = user.statusLabel === 'Disabled'
  return (
    <SheetShell
      sheetKey={`user:${id}`}
      title={user.name}
      footer={
        <>
          {disabled ? (
            <Button
              onClick={async () => {
                await setUserStatus(id, 'ok', 'Active')
                toast(`${user.name} enabled`)
              }}
            >
              Enable user
            </Button>
          ) : (
            <Button variant='outlineDanger' onClick={() => confirmByKey(`disable:${id}`)}>
              Disable user…
            </Button>
          )}
          <Spacer />
          <Button onClick={() => confirmByKey(`revokeall:${id}`)}>Revoke all sessions…</Button>
          <Button
            variant='pri'
            onClick={() => toast(user.status === 'er' ? 'Account unlocked' : 'Reset email sent')}
          >
            {user.status === 'er' ? 'Unlock' : 'Send password reset'}
          </Button>
        </>
      }
    >
      <div className='mb-4 flex flex-wrap gap-2'>
        <StatusDot tone={user.status}>{user.statusLabel}</StatusDot>
        {user.mfa !== '—' ? <Tag tone='ok'>MFA: {user.mfa}</Tag> : <Tag>No MFA</Tag>}
      </div>
      <Box>
        <RowList
          rows={[
            {
              label: 'Email',
              value: (
                <>
                  {user.email}
                  {user.status === 'wa' ? (
                    <>
                      {' '}
                      <Tag tone='wa'>not verified</Tag>
                    </>
                  ) : null}
                </>
              ),
            },
            {
              label: 'User ID',
              value: (
                <CopyButton value={userDisplayId(user)} strong onCopied={() => toast('Copied')} />
              ),
            },
            { label: 'Created', value: user.created },
            { label: 'Last sign-in', value: user.lastSignIn },
            { label: 'Roles', value: <CodeKey>patient</CodeKey> },
            { label: 'Organisation', value: '—' },
          ]}
        />
      </Box>
      <SectionTitle title='Sessions' />
      <Box>
        <DataTable
          rows={[
            { device: 'Safari on iPhone', seen: user.lastSignIn },
            { device: 'Chrome on Windows', seen: '3 days ago' },
          ]}
          rowKey={(s) => s.device}
          columns={[
            { key: 'device', header: 'Device', cell: (s) => s.device },
            {
              key: 'location',
              header: 'Location',
              hideOnMobile: true,
              cell: () => <Muted>Lyon, FR</Muted>,
            },
            { key: 'seen', header: 'Last seen', cell: (s) => <Muted>{s.seen}</Muted> },
            {
              key: 'revoke',
              header: '',
              shrink: true,
              cell: () => (
                <Button size='sm' variant='ghost' onClick={() => toast('Session revoked')}>
                  Revoke
                </Button>
              ),
            },
          ]}
        />
      </Box>
    </SheetShell>
  )
}
