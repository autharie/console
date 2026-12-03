import { useState, type ReactNode } from 'react'

import { useDeploymentState, useSaveSchedule, useSetRestored } from '@/api/deployment.api'
import { Callout, Field, SectionTitle, Tag } from '@/components/mockup'
import { closeLayer, SheetFrame, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import {
  FREQUENCIES,
  OFFERS,
  RESTORE_DATA_PLANES,
  RETENTIONS,
  SCHEDULE_TIMES,
  UPGRADE_CHANGES,
} from '../../data/settings'
import { OptionCards } from '../ui/option-cards'
import { plainOptions } from '../ui/select-options'
import { SimpleSelect } from '../ui/simple-select'
import { deploymentLabel, deploymentSubject, startUpgrade } from './lifecycle'
import { SheetUrlGuard } from './sheet-url-guard'

function Footer({ children }: { children: ReactNode }) {
  return (
    <>
      <span className='flex-1' />
      <Button variant='ghost' onClick={closeLayer}>
        Cancel
      </Button>
      {children}
    </>
  )
}

export function UpgradeSheet({ deploymentId }: { deploymentId: string }) {
  const [when, setWhen] = useState('now')
  const name = deploymentLabel(deploymentId)
  const subject = deploymentSubject(deploymentId)
  const submit = () => {
    if (when === 'now') startUpgrade(deploymentId)
    closeLayer()
    toast(
      when === 'now' ? `${subject} is upgrading to 0.9.2` : 'Upgrade scheduled for Sunday 03:00'
    )
  }
  return (
    <SheetFrame
      title={`Upgrade ${name} to 0.9.2`}
      footer={
        <Footer>
          <Button variant='pri' onClick={submit}>
            {when === 'now' ? 'Upgrade now' : 'Schedule upgrade'}
          </Button>
        </Footer>
      }
    >
      <SheetUrlGuard sheetKey='upgrade' />
      <Callout tone='neutral' icon='info'>
        No downtime: pods are replaced one at a time. About 6 minutes.
      </Callout>
      <SectionTitle title='What changes' />
      <ul className='mb-5 grid list-none gap-2 p-0 text-[13.5px]'>
        {UPGRADE_CHANGES.map((c) => (
          <li key={c.text} className='flex items-baseline gap-2'>
            <Tag tone={c.brand ? 'br' : undefined}>{c.tag}</Tag> {c.text}
          </li>
        ))}
      </ul>
      <OptionCards
        label='When'
        value={when}
        onChange={setWhen}
        options={[
          { value: 'now', title: 'Now', detail: 'Starts in a few seconds' },
          { value: 'window', title: 'Maintenance window', detail: 'Sunday Dec 6, 03:00' },
        ]}
      />
    </SheetFrame>
  )
}

export function ScheduleSheet({ deploymentId }: { deploymentId: string }) {
  const current = useDeploymentState(deploymentId).data?.schedule
  const save = useSaveSchedule(deploymentId)
  const [frequency, setFrequency] = useState(current?.frequency ?? 'Every day')
  const [at, setAt] = useState(current?.at ?? '03:00')
  const [retention, setRetention] = useState(current?.retention ?? '30 days')
  const submit = () =>
    save.mutate(
      { frequency, at, retention },
      {
        onSuccess: () => {
          closeLayer()
          toast('Backup schedule saved')
        },
      }
    )
  return (
    <SheetFrame
      title='Backup schedule'
      footer={
        <Footer>
          <Button variant='pri' onClick={submit}>
            Save schedule
          </Button>
        </Footer>
      }
    >
      <SheetUrlGuard sheetKey='schedule' />
      <Field label='Frequency'>
        <SimpleSelect
          label='Frequency'
          value={frequency}
          onChange={setFrequency}
          options={plainOptions(FREQUENCIES)}
        />
      </Field>
      {frequency === 'Every day' ? (
        <Field label='Time, Paris'>
          <SimpleSelect
            label='Time, Paris'
            value={at}
            onChange={setAt}
            options={plainOptions(SCHEDULE_TIMES)}
          />
        </Field>
      ) : null}
      <Field label='Keep snapshots for' hint='90 days uses about 12 GB of storage.'>
        <SimpleSelect
          label='Keep snapshots for'
          value={retention}
          onChange={setRetention}
          options={plainOptions(RETENTIONS)}
        />
      </Field>
    </SheetFrame>
  )
}

export function RestoreSheet({
  deploymentId,
  snapshot,
}: {
  deploymentId: string
  snapshot: string
}) {
  const setRestored = useSetRestored(deploymentId)
  const [name, setName] = useState('acme-prod-restore')
  const [plane, setPlane] = useState('fr-par-1')
  const [error, setError] = useState<string | null>(null)
  const source = deploymentSubject(deploymentId)
  const submit = () => {
    const value = name.trim()
    if (!value || !/^[a-z0-9-]+$/.test(value)) {
      setError('Lowercase letters, digits and dashes')
      toast('Check the highlighted fields')
      return
    }
    setRestored.mutate(value, {
      onSuccess: () => {
        closeLayer()
        toast(`${value} is being restored, about 6 min`)
      },
    })
  }
  return (
    <SheetFrame
      title='Restore snapshot'
      footer={
        <Footer>
          <Button variant='pri' onClick={submit}>
            Restore
          </Button>
        </Footer>
      }
    >
      <SheetUrlGuard sheetKey={`restore:${snapshot}`} />
      <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
        Creates a new deployment from the snapshot of {snapshot}. {source} keeps running.
      </p>
      <Field label='New deployment name' error={error}>
        <Input
          value={name}
          aria-label='New deployment name'
          aria-invalid={error !== null}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
        />
      </Field>
      <Field label='Data plane'>
        <SimpleSelect
          label='Data plane'
          value={plane}
          onChange={setPlane}
          options={plainOptions(RESTORE_DATA_PLANES)}
        />
      </Field>
      <Callout tone='neutral' icon='info'>
        About 6 minutes. Test it, then cut over from this page.
      </Callout>
    </SheetFrame>
  )
}

export function OffersSheet({ deploymentId }: { deploymentId: string }) {
  const current = useDeploymentState(deploymentId).data?.offer ?? 'Business'
  const [offer, setOffer] = useState(current)
  const same = offer === current
  const name = deploymentSubject(deploymentId)
  return (
    <SheetFrame
      title='Change offer'
      footer={
        same ? (
          <>
            <span className='flex-1' />
            <Button onClick={closeLayer}>Close</Button>
          </>
        ) : (
          <Footer>
            <Button variant='pri' disabled>
              Switch offer
            </Button>
          </Footer>
        )
      }
    >
      <SheetUrlGuard sheetKey='offers' />
      <OptionCards
        label='Offer'
        value={offer}
        onChange={setOffer}
        options={OFFERS.map((o) => ({
          value: o.name,
          title: `${o.name} · ${o.price}`,
          detail: o.spec,
        }))}
      />
      {offer === 'Starter' ? (
        <Callout tone='er' icon='alert'>
          {name} uses 7.1 GiB of database. Starter allows 5 GiB, and one replica means a short
          outage on each upgrade.
        </Callout>
      ) : same ? (
        <Callout tone='neutral' icon='info'>
          {name} is on this offer.
        </Callout>
      ) : null}
    </SheetFrame>
  )
}
