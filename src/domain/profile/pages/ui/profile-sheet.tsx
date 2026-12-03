import { useState } from 'react'

import { Field, Box, DataTable, SectionTitle, StatusDot, type Column } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Session = { device: string; current: boolean; location: string; lastSeen: string }

type ProfileSheetProps = {
  initial: { first: string; last: string }
  email: string
  sessions: Session[]
  onSave: (values: { first: string; last: string }) => void
}

const columns: Column<Session>[] = [
  {
    key: 'device',
    header: 'Device',
    cell: (s) => (
      <>
        {s.device}
        {s.current ? <span className='text-subtle'> · this device</span> : null}
      </>
    ),
  },
  {
    key: 'location',
    header: 'Location',
    hideOnMobile: true,
    cell: (s) => <span className='text-muted-foreground'>{s.location}</span>,
  },
  {
    key: 'seen',
    header: 'Last seen',
    cell: (s) => <span className='text-muted-foreground'>{s.lastSeen}</span>,
  },
]

function Row({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className='flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0'>
      <span className='flex-1'>
        <span className='block font-medium'>{title}</span>
        <span className='block text-[12.5px] text-subtle'>{sub}</span>
      </span>
      {children}
    </div>
  )
}

export function ProfileSheet({ initial, email, sessions, onSave }: ProfileSheetProps) {
  const [first, setFirst] = useState(initial.first)
  const [last, setLast] = useState(initial.last)
  const [error, setError] = useState('')

  const save = () => {
    if (!first.trim()) {
      setError('Enter your first name')
      return
    }
    onSave({ first: first.trim(), last: last.trim() })
  }

  return (
    <SheetFrame
      title='Your profile'
      footer={
        <>
          <Button variant='ghost' onClick={closeLayer}>
            Cancel
          </Button>
          <Button variant='pri' onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        <Field label='First name' error={error}>
          <Input
            value={first}
            aria-label='First name'
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setFirst(e.target.value)
              setError('')
            }}
          />
        </Field>
        <Field label='Last name'>
          <Input value={last} aria-label='Last name' onChange={(e) => setLast(e.target.value)} />
        </Field>
      </div>
      <Field label='Email' hint='Contact support to change it.'>
        <Input value={email} disabled aria-label='Email' readOnly />
      </Field>
      <SectionTitle title='Sign-in' />
      <Box>
        <Row title='Passkey' sub='MacBook Pro · added Mar 1'>
          <Button variant='ghost' size='sm' onClick={() => toast('Passkey removed')}>
            Remove
          </Button>
        </Row>
        <Row title='Password' sub='Changed 3 months ago'>
          <Button size='sm' onClick={() => toast('Reset link sent to nathael@acme-sante.fr')}>
            Change
          </Button>
        </Row>
        <Row title='Authenticator app' sub='Asked when signing in from a new device'>
          <StatusDot tone='ok'>On</StatusDot>
        </Row>
      </Box>
      <SectionTitle title='Sessions' />
      <Box>
        <DataTable columns={columns} rows={sessions} rowKey={(s) => s.device} />
      </Box>
    </SheetFrame>
  )
}
