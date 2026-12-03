import { useRef, useState } from 'react'

import {
  importUsers,
  useCreateIdentityUser,
  useDeleteIdentityUser,
  useIdentityUser,
  useResetUserPassword,
  useRevokeUserSessions,
  useSetUserEnabled,
  useUnlockUser,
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
import { closeLayer, confirmDialog, toast } from '@/components/mockup/layer'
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
import { FieldRow, Mono, Muted, Spacer, SwitchBox, SwitchRow, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { CloseFooter, SheetShell, SubmitFooter } from '../sheet-kit'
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
  const resetList = useResetUserList()
  const create = useCreateIdentityUser()
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null)
  const { values, set, errors, setErrors } = useFields({ email: '', first: '', last: '' })

  const submit = async () => {
    const found = checkRules([
      { key: 'email', value: values.email, message: 'Enter a valid email', test: isEmail },
    ])
    if (reportErrors(found, setErrors)) return
    try {
      const user = await create.mutateAsync(values)
      resetList()
      setCreated({ email: values.email.trim(), password: user.temporaryPassword })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The user could not be created')
    }
  }

  if (created) {
    return (
      <SheetShell sheetKey='newuser' title='User created' footer={<CloseFooter />}>
        <TemporaryPassword
          intro={`${created.email} can sign in with this temporary password. They are asked to change it at their first sign-in.`}
          password={created.password}
        />
      </SheetShell>
    )
  }

  return (
    <SheetShell
      sheetKey='newuser'
      title='Create user'
      footer={<SubmitFooter label='Create user' onSubmit={submit} disabled={create.isPending} />}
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
      <Muted>
        A temporary password is generated for them. You see it once, after the user is created.
      </Muted>
    </SheetShell>
  )
}

function TemporaryPassword({ intro, password }: { intro: string; password: string }) {
  return (
    <div className='mb-4 flex flex-col gap-2'>
      <Muted>{intro}</Muted>
      <Box>
        <RowList
          rows={[
            {
              label: 'Temporary password',
              value: <CopyButton value={password} strong onCopied={() => toast('Copied')} />,
            },
          ]}
        />
      </Box>
      <Muted>It is not stored anywhere and cannot be shown again.</Muted>
    </div>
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
  const query = useIdentityUser(id)
  const setEnabled = useSetUserEnabled()
  const reset = useResetUserPassword()
  const unlock = useUnlockUser()
  const revoke = useRevokeUserSessions()
  const remove = useDeleteIdentityUser()
  const [password, setPassword] = useState<string | null>(null)
  const view = query.data

  if (!view) {
    return (
      <SheetShell sheetKey={`user:${id}`} title='User' footer={<CloseFooter />}>
        <Muted>{query.error ? query.error.message : 'Asking the data plane for this user…'}</Muted>
        {query.error ? (
          <Button size='sm' onClick={() => void query.refetch()}>
            Retry
          </Button>
        ) : null}
      </SheetShell>
    )
  }

  const { user, sessions } = view
  const disabled = user.statusLabel === 'Disabled'
  const run = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work()
      toast(done)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The data plane refused the request')
    }
  }

  return (
    <SheetShell
      sheetKey={`user:${id}`}
      title={user.name}
      footer={
        <>
          {disabled ? (
            <Button
              disabled={setEnabled.isPending}
              onClick={() =>
                void run(
                  () => setEnabled.mutateAsync({ id, enabled: true }),
                  `${user.name} enabled`
                )
              }
            >
              Enable user
            </Button>
          ) : (
            <Button
              variant='outlineDanger'
              onClick={() =>
                confirmDialog({
                  title: `Disable ${user.name}?`,
                  body: 'They cannot sign in again until you enable them.',
                  confirmLabel: 'Disable user',
                  danger: true,
                  onConfirm: () =>
                    void run(
                      () => setEnabled.mutateAsync({ id, enabled: false }),
                      `${user.name} disabled`
                    ),
                })
              }
            >
              Disable user…
            </Button>
          )}
          <Button
            variant='outlineDanger'
            onClick={() =>
              confirmDialog({
                title: `Delete ${user.name}?`,
                body: 'The account and its sessions are removed from the realm. This cannot be undone.',
                typeToConfirm: user.email === '—' ? user.name : user.email,
                confirmLabel: 'Delete user',
                danger: true,
                onConfirm: () =>
                  void run(async () => {
                    await remove.mutateAsync({ id })
                    closeLayer()
                  }, `${user.name} deleted`),
              })
            }
          >
            Delete…
          </Button>
          <Spacer />
          <Button
            disabled={sessions.length === 0}
            onClick={() =>
              confirmDialog({
                title: 'Sign out of every device?',
                body: `${user.name} is signed out of ${sessions.length} session${sessions.length === 1 ? '' : 's'} and must sign in again.`,
                confirmLabel: 'Revoke all sessions',
                onConfirm: () =>
                  void run(async () => {
                    const done = await revoke.mutateAsync({ id })
                    toast(`${done.revoked} session${done.revoked === 1 ? '' : 's'} revoked`)
                  }, `All sessions of ${user.name} revoked`),
              })
            }
          >
            Revoke all sessions…
          </Button>
          <Button
            variant='pri'
            disabled={reset.isPending}
            onClick={() =>
              confirmDialog({
                title: `Reset the password of ${user.name}?`,
                body: 'A new temporary password replaces the current one. You see it once.',
                confirmLabel: 'Reset password',
                onConfirm: () =>
                  void run(async () => {
                    const done = await reset.mutateAsync({ id })
                    setPassword(done.temporaryPassword)
                  }, 'Password reset'),
              })
            }
          >
            Reset password
          </Button>
        </>
      }
    >
      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <StatusDot tone={user.status}>{user.statusLabel}</StatusDot>
        {view.requiredActions.includes('update_password') ? (
          <Tag tone='wa'>must change password</Tag>
        ) : null}
        <Button
          size='sm'
          variant='ghost'
          disabled={unlock.isPending}
          onClick={() => void run(() => unlock.mutateAsync({ id }), 'Account unlocked')}
        >
          Unlock account
        </Button>
      </div>
      {password ? (
        <TemporaryPassword intro={`New password for ${user.name}.`} password={password} />
      ) : null}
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
              value: <CopyButton value={user.id} strong onCopied={() => toast('Copied')} />,
            },
            { label: 'Created', value: user.created },
            { label: 'Last sign-in', value: user.lastSignIn },
          ]}
        />
      </Box>
      <SectionTitle title='Sessions' />
      <Box>
        {sessions.length === 0 ? (
          <Muted>No active session.</Muted>
        ) : (
          <DataTable
            rows={sessions}
            rowKey={(s) => s.id}
            columns={[
              { key: 'device', header: 'Device', cell: (s) => s.device },
              {
                key: 'address',
                header: 'Address',
                hideOnMobile: true,
                cell: (s) => <Muted>{s.address}</Muted>,
              },
              { key: 'seen', header: 'Last seen', cell: (s) => <Muted>{s.lastSeen}</Muted> },
            ]}
          />
        )}
      </Box>
    </SheetShell>
  )
}
