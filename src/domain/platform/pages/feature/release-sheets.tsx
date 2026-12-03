import { useState } from 'react'

import { platformActions, usePlatformReleases } from '@/api/platform.api'
import { Callout, Field, RowList, SectionTitle } from '@/components/mockup'
import { SheetFrame, closeLayer, confirmByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Box } from '@/components/mockup'
import { RiskTag } from '../ui/releases-page'
import { Mono } from '../ui/cells'
import { attempt } from '../../notify'
import { SheetScope } from './sheet-scope'

type Errors = { version?: string; notes?: string }

export function PublishReleaseSheet() {
  const [version, setVersion] = useState('')
  const [risk, setRisk] = useState<'none' | 'breaking'>('none')
  const [from, setFrom] = useState('')
  const [operator, setOperator] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const submit = async () => {
    const next: Errors = {}
    if (!/^\d+\.\d+\.\d+$/.test(version.trim())) next.version = 'Enter a version like 0.9.3'
    if (!notes.trim()) next.notes = 'Say what changed'
    setErrors(next)
    if (next.version || next.notes) {
      toast('Check the highlighted fields')
      return
    }
    await attempt(async () => {
      const { resumed } = await platformActions.publishRelease({
        version: version.trim(),
        risk,
        upgradesFrom: from.trim(),
        minOperator: operator.trim(),
        notes: notes.trim(),
      })
      closeLayer()
      toast(
        resumed
          ? `${version.trim()} was already created, now published`
          : `${version.trim()} published`
      )
    })
  }

  return (
    <SheetScope>
      <SheetFrame
        title='Publish release'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' onClick={submit}>
              Publish
            </Button>
          </>
        }
      >
        <div className='grid grid-cols-2 gap-x-4 max-sm:grid-cols-1'>
          <Field label='Version' error={errors.version}>
            <Input
              aria-label='Version'
              placeholder='0.9.3'
              value={version}
              aria-invalid={errors.version ? true : undefined}
              onChange={(e) => setVersion(e.target.value)}
            />
          </Field>
          <Field label='Risk'>
            <Select
              value={risk}
              onValueChange={(v) => setRisk(v === 'breaking' ? 'breaking' : 'none')}
            >
              <SelectTrigger aria-label='Risk'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='none'>None</SelectItem>
                <SelectItem value='breaking'>Breaking</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label='Upgrades from' hint='Versions that can upgrade straight to this one.'>
          <Input
            aria-label='Upgrades from'
            placeholder='0.9.1, 0.9.2'
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label='Minimum operator version'>
          <Input
            aria-label='Minimum operator version'
            placeholder='1.4.0'
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
          />
        </Field>
        <Field label='Release notes' error={errors.notes}>
          <Textarea
            aria-label='Release notes'
            placeholder='What changed, and anything that needs attention.'
            value={notes}
            aria-invalid={errors.notes ? true : undefined}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}

export function ReleaseDetailSheet({ version }: { version: string }) {
  const release = usePlatformReleases().data?.find((r) => r.version === version)
  if (!release) return null
  return (
    <SheetScope>
      <SheetFrame
        title={
          <>
            FerrisKey {release.version}{' '}
            {release.risk === 'none' ? null : <RiskTag risk={release.risk} />}
          </>
        }
        footer={
          <>
            {release.risk === 'withdrawn' ? null : (
              <Button
                variant='outlineDanger'
                className='mr-auto'
                onClick={() => confirmByKey(`withdraw:${release.version}`)}
              >
                Withdraw…
              </Button>
            )}
            <Button onClick={closeLayer}>Close</Button>
          </>
        }
      >
        <Box>
          <RowList
            rows={[
              { label: 'Published', value: release.published },
              { label: 'Upgrades from', value: <Mono>{release.upgradesFrom}</Mono> },
              { label: 'Minimum operator', value: <Mono>{release.minOperator}</Mono> },
              { label: 'Deployments on it', value: String(release.deployments) },
            ]}
          />
        </Box>
        <SectionTitle title='Release notes' />
        <p className='m-0'>{release.notes}</p>
        {release.risk === 'breaking' ? (
          <Callout tone='wa' icon='tri' className='mt-6'>
            Upgrades to this version wait for each customer, even with automatic upgrades on.
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
