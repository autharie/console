import { useState } from 'react'

import type { Schemas } from '@/api/api.client'
import { platformActions, usePlatformReleases } from '@/api/platform.api'
import { Box, Callout, Field, RowList, SectionTitle } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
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
import { attempt } from '../../notify'
import { EMPTY_PUBLISH_FORM, validatePublish, type PublishErrors } from '../../releases/publish'
import { KIND_LABELS, RISK_LABELS, stillServing } from '../../releases/status'
import { Mono } from '../ui/cells'
import { moveRelease, offerRelease } from './release-actions'
import { ReleaseActions, RiskTag, StatusTag } from '../ui/releases-page'
import { SheetScope } from './sheet-scope'

const RISKS: Schemas.BreakingRisk[] = ['none', 'config', 'breaking']

const toRisk = (value: string): Schemas.BreakingRisk =>
  RISKS.find((risk) => risk === value) ?? 'none'

export function PublishReleaseSheet({ kind }: { kind: Schemas.DeploymentKind }) {
  const [form, setForm] = useState(EMPTY_PUBLISH_FORM)
  const [errors, setErrors] = useState<PublishErrors>({})
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }))

  const submit = async () => {
    const result = validatePublish(form)
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    await attempt(async () => {
      await platformActions.publishRelease(kind, result.request)
      closeLayer()
      toast(`${result.request.version} planned`)
    })
  }

  return (
    <SheetScope>
      <SheetFrame
        title={`Publish ${KIND_LABELS[kind]} release`}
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
              placeholder='26.0.1'
              value={form.version}
              aria-invalid={errors.version ? true : undefined}
              onChange={(e) => set({ version: e.target.value })}
            />
          </Field>
          <Field label='Risk'>
            <Select value={form.risk} onValueChange={(v) => set({ risk: toRisk(v) })}>
              <SelectTrigger aria-label='Risk'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RISKS.map((risk) => (
                  <SelectItem key={risk} value={risk}>
                    {RISK_LABELS[risk]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field
          label='Steps through'
          hint='Versions to pass through to reach this one, comma-separated.'
          error={errors.stepsThrough}
        >
          <Input
            aria-label='Steps through'
            placeholder='25.0.4, 25.1.0'
            value={form.stepsThrough}
            aria-invalid={errors.stepsThrough ? true : undefined}
            onChange={(e) => set({ stepsThrough: e.target.value })}
          />
        </Field>
        <Field label='Minimum operator version' error={errors.minimumOperatorVersion}>
          <Input
            aria-label='Minimum operator version'
            placeholder='1.4.0'
            value={form.minimumOperatorVersion}
            aria-invalid={errors.minimumOperatorVersion ? true : undefined}
            onChange={(e) => set({ minimumOperatorVersion: e.target.value })}
          />
        </Field>
        <Field label='Release notes' hint='Optional.'>
          <Textarea
            aria-label='Release notes'
            placeholder='What changed, and anything that needs attention.'
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}

export function ReleaseDetailSheet({
  kind,
  version,
}: {
  kind: Schemas.DeploymentKind
  version: string
}) {
  const release = usePlatformReleases(kind).data?.find((r) => r.version === version)
  if (!release) return null
  return (
    <SheetScope>
      <SheetFrame
        title={
          <>
            {KIND_LABELS[kind]} {release.version} <StatusTag status={release.status} />{' '}
            <RiskTag risk={release.risk} />
          </>
        }
        footer={
          <>
            <span className='mr-auto'>
              <ReleaseActions
                release={release}
                onMove={(status) => moveRelease(kind, release, status)}
                onOffer={() => offerRelease(kind, release)}
              />
            </span>
            <Button onClick={closeLayer}>Close</Button>
          </>
        }
      >
        <Box>
          <RowList
            rows={[
              { label: 'Published', value: release.published },
              { label: 'Audience', value: release.audience },
              { label: 'Upgrades from', value: <Mono>{release.upgradesFrom}</Mono> },
              { label: 'Minimum operator', value: <Mono>{release.minOperator}</Mono> },
              {
                label: 'Deployments on it',
                value: release.deployments === 0 ? 'nothing runs it' : String(release.deployments),
              },
            ]}
          />
        </Box>
        {stillServing(release.status, release.deployments) ? (
          <Callout tone='wa' icon='tri' className='mt-6'>
            Withdrawn, but {release.deployments} deployments are still serving it.
          </Callout>
        ) : null}
        <SectionTitle title='Release notes' />
        <p className='m-0'>{release.notes || 'No notes.'}</p>
        {release.risk === 'breaking' ? (
          <Callout tone='wa' icon='tri' className='mt-6'>
            Upgrades to this version wait for each customer, even with automatic upgrades on.
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
