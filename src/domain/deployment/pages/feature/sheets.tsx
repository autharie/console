import { useState, type ReactNode } from 'react'

import {
  apiMessage,
  useBackups,
  useBackupSchedule,
  useBillingTiers,
  useDeployment,
  useDeploymentDetail,
  useOffers,
  useRegionNames,
  useReleaseAvailability,
  useRestoreBackup,
  useSaveSchedule,
  useSubscription,
  useSwitchOffer,
  useUpgrade,
} from '@/api/deployment.api'
import { isApiError } from '@/api/http'
import { Callout, Field, SectionTitle, Tag } from '@/components/mockup'
import { closeLayer, SheetFrame, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { FREQUENCY_DAILY, FREQUENCY_WEEKLY, scheduleOf, stampLabel } from '../../adapters/backups'
import { offerCards } from '../../adapters/offer'
import { DAY_OPTIONS, nextRelease, nextWindowLabel } from '../../adapters/upgrade'
import { RETENTIONS, SCHEDULE_TIMES } from '../../data/settings'
import { USED_STORAGE_GIB } from '../../data/settings'
import { OptionCards } from '../ui/option-cards'
import { plainOptions } from '../ui/select-options'
import { SimpleSelect } from '../ui/simple-select'
import { deploymentLabel, deploymentSubject } from './lifecycle'
import { firstProblem } from './first-problem'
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

const RISK_LABEL = { breaking: 'Breaking', config: 'Config' } as const

export function UpgradeSheet({ deploymentId }: { deploymentId: string }) {
  const [when, setWhen] = useState('now')
  const deployment = useDeployment(deploymentId)
  const detail = useDeploymentDetail(deploymentId)
  const releases = useReleaseAvailability(deploymentId)
  const upgrade = useUpgrade()
  const name = deploymentLabel(deploymentId)
  const subject = deploymentSubject(deploymentId)
  const view = detail.data?.view
  const next = view && releases.data ? nextRelease(releases.data, view.version) : null
  const problem = firstProblem(detail, releases)

  const submit = () => {
    if (!next || !deployment) return
    if (when !== 'now') {
      toast('Maintenance window scheduling is not available yet. Upgrade now instead.')
      return
    }
    upgrade.mutate(
      { orgId: deployment.orgId, id: deploymentId, version: next.version },
      {
        onSuccess: () => {
          closeLayer()
          toast(`${subject} is upgrading to ${next.version}`)
        },
        onError: (error) => toast(apiMessage(error)),
      }
    )
  }

  return (
    <SheetFrame
      title={next ? `Upgrade ${name} to ${next.version}` : `Upgrade ${name}`}
      footer={
        next ? (
          <Footer>
            <Button variant='pri' onClick={submit} disabled={upgrade.isPending}>
              {when === 'now' ? 'Upgrade now' : 'Schedule upgrade'}
            </Button>
          </Footer>
        ) : (
          <>
            <span className='flex-1' />
            <Button onClick={closeLayer}>Close</Button>
          </>
        )
      }
    >
      <SheetUrlGuard sheetKey='upgrade' />
      {problem ??
        (next ? (
          <>
            <Callout tone='neutral' icon='info'>
              No downtime: pods are replaced one at a time. About 6 minutes.
            </Callout>
            <SectionTitle title='What changes' />
            <ul className='mb-5 grid list-none gap-2 p-0 text-[13.5px]'>
              {next.risk !== 'none' ? (
                <li className='flex items-baseline gap-2'>
                  <Tag tone={next.risk === 'breaking' ? 'er' : 'wa'}>{RISK_LABEL[next.risk]}</Tag>
                  {next.risk === 'breaking'
                    ? 'This version contains breaking changes.'
                    : 'This version needs a configuration change.'}
                </li>
              ) : null}
              {next.notes.map((line) => (
                <li key={line} className='flex items-baseline gap-2'>
                  {line}
                </li>
              ))}
            </ul>
            <OptionCards
              label='When'
              value={when}
              onChange={setWhen}
              options={[
                { value: 'now', title: 'Now', detail: 'Starts in a few seconds' },
                {
                  value: 'window',
                  title: 'Maintenance window',
                  detail: nextWindowLabel(view?.maintenance_window, new Date()),
                },
              ]}
            />
          </>
        ) : (
          <Callout tone='neutral' icon='info'>
            {name} runs the newest version available to it.
          </Callout>
        ))}
    </SheetFrame>
  )
}

export function ScheduleSheet({ deploymentId }: { deploymentId: string }) {
  const schedule = useBackupSchedule(deploymentId)
  const save = useSaveSchedule(deploymentId)
  const current = schedule.data ? scheduleOf(schedule.data) : undefined
  const [frequency, setFrequency] = useState<string | null>(null)
  const [at, setAt] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [retention, setRetention] = useState<string | null>(null)
  const problem = firstProblem(schedule)

  const chosenFrequency = frequency ?? current?.frequency ?? FREQUENCY_DAILY
  const chosenAt = at ?? current?.at ?? '03:00'
  const chosenDay = day ?? current?.day ?? 'mon'
  const chosenRetention = retention ?? current?.retention ?? '30 days'
  const retentions = RETENTIONS.includes(chosenRetention)
    ? RETENTIONS
    : [...RETENTIONS, chosenRetention]
  const times = SCHEDULE_TIMES.includes(chosenAt) ? SCHEDULE_TIMES : [...SCHEDULE_TIMES, chosenAt]

  const submit = () =>
    save.mutate(
      {
        draft: {
          frequency: chosenFrequency,
          at: chosenAt,
          day: chosenDay,
          retention: chosenRetention,
        },
        current: schedule.data,
      },
      {
        onSuccess: () => {
          closeLayer()
          toast('Backup schedule saved')
        },
        onError: (error) => toast(apiMessage(error)),
      }
    )

  return (
    <SheetFrame
      title='Backup schedule'
      footer={
        <Footer>
          <Button variant='pri' onClick={submit} disabled={save.isPending || !schedule.data}>
            Save schedule
          </Button>
        </Footer>
      }
    >
      <SheetUrlGuard sheetKey='schedule' />
      {problem ?? (
        <>
          <Field label='Frequency'>
            <SimpleSelect
              label='Frequency'
              value={chosenFrequency}
              onChange={setFrequency}
              options={plainOptions([FREQUENCY_DAILY, FREQUENCY_WEEKLY])}
            />
          </Field>
          {chosenFrequency === FREQUENCY_WEEKLY ? (
            <Field label='Day'>
              <SimpleSelect label='Day' value={chosenDay} onChange={setDay} options={DAY_OPTIONS} />
            </Field>
          ) : null}
          <Field label='Time, Paris'>
            <SimpleSelect
              label='Time, Paris'
              value={chosenAt}
              onChange={setAt}
              options={plainOptions(times)}
            />
          </Field>
          <Field label='Keep snapshots for' hint='90 days uses about 12 GB of storage.'>
            <SimpleSelect
              label='Keep snapshots for'
              value={chosenRetention}
              onChange={setRetention}
              options={plainOptions(retentions)}
            />
          </Field>
        </>
      )}
    </SheetFrame>
  )
}

const NAME_RULE = /^[a-z0-9-]+$/

export function RestoreSheet({
  deploymentId,
  snapshot,
}: {
  deploymentId: string
  snapshot: string
}) {
  const restore = useRestoreBackup(deploymentId)
  const backups = useBackups(deploymentId)
  const regions = useRegionNames()
  const [name, setName] = useState(`${deploymentLabel(deploymentId)}-restore`)
  const [plane, setPlane] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const source = deploymentSubject(deploymentId)
  const backup = backups.data?.find((b) => b.id === snapshot)

  const submit = () => {
    const value = name.trim()
    if (!value || !NAME_RULE.test(value)) {
      setError('Lowercase letters, digits and dashes')
      return
    }
    restore.mutate(
      { backupId: snapshot, name: value, region: plane },
      {
        onSuccess: () => {
          closeLayer()
          toast(`${value} is being restored, about 6 min`)
        },
        onError: (e) => {
          if (isApiError(e) && (e.status === 400 || e.status === 422)) setError(e.message)
          else toast(apiMessage(e))
        },
      }
    )
  }

  return (
    <SheetFrame
      title='Restore snapshot'
      footer={
        <Footer>
          <Button variant='pri' onClick={submit} disabled={restore.isPending || !backup}>
            Restore
          </Button>
        </Footer>
      }
    >
      <SheetUrlGuard sheetKey={`restore:${snapshot}`} />
      {firstProblem(backups) ?? (
        <>
          <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
            Creates a new deployment from the snapshot of{' '}
            {backup ? stampLabel(backup.started_at) : 'this snapshot'}. {source} keeps running.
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
              value={plane ?? ''}
              onChange={setPlane}
              options={plainOptions(regions.data ?? [])}
              placeholder='Same as the source'
              disabled={!regions.data?.length}
            />
          </Field>
          <Callout tone='neutral' icon='info'>
            About 6 minutes. Test it, then cut over from this page.
          </Callout>
        </>
      )}
    </SheetFrame>
  )
}

export function OffersSheet({ deploymentId }: { deploymentId: string }) {
  const offers = useOffers()
  const tiers = useBillingTiers()
  const subscription = useSubscription(deploymentId)
  const switchOffer = useSwitchOffer(deploymentId)
  const [picked, setPicked] = useState<string | null>(null)
  const name = deploymentSubject(deploymentId)
  const cards = offers.data ? offerCards(tiers.data ?? [], offers.data) : []
  const currentOffer = subscription.data?.offer
  const currentCode = subscription.data?.tier
  const selected = picked ?? cards.find((c) => c.code === currentCode)?.offer ?? currentOffer ?? ''
  const card = cards.find((c) => c.offer === selected)
  const same = selected === currentOffer
  const problem = firstProblem(offers, tiers, subscription)

  const submit = () => {
    if (!card?.code) return
    switchOffer.mutate(card.code, {
      onSuccess: () => {
        closeLayer()
        toast(`${name} switched to ${card.name}`)
      },
      onError: (error) => toast(apiMessage(error)),
    })
  }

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
            <Button
              variant='pri'
              disabled={!card?.code || !card.open || switchOffer.isPending}
              onClick={submit}
            >
              Switch offer
            </Button>
          </Footer>
        )
      }
    >
      <SheetUrlGuard sheetKey='offers' />
      {problem ?? (
        <>
          <OptionCards
            label='Offer'
            value={selected}
            onChange={setPicked}
            options={cards.map((o) => ({
              value: o.offer,
              title: `${o.name} · ${o.price}`,
              detail: o.spec,
              disabled: !o.open && o.offer !== currentOffer,
            }))}
          />
          {card && !card.open && !same ? (
            <Callout tone='er' icon='alert'>
              This offer is not open to your organisation
              {card.openedBy ? `. It opens with the ${card.openedBy} plan` : ''}.
            </Callout>
          ) : card && !same && card.storageGib < USED_STORAGE_GIB ? (
            <Callout tone='er' icon='alert'>
              {name} uses {USED_STORAGE_GIB} GiB of database. {card.name} allows {card.storageGib}{' '}
              GiB.
            </Callout>
          ) : same ? (
            <Callout tone='neutral' icon='info'>
              {name} is on this offer.
            </Callout>
          ) : null}
        </>
      )}
    </SheetFrame>
  )
}
