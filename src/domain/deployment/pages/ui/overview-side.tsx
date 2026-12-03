import type { ReactNode } from 'react'

import {
  Box,
  CopyButton,
  Meters,
  RowList,
  Tag,
  Timeline,
  type MeterItem,
  type TimelineItem,
} from '@/components/mockup'

import { FerrisKeyMark } from './ferriskey-mark'

type InstanceBoxProps = {
  host: string
  issuer: string
  version: string
  offer: string
  offerSpec: string
  runsOn: string
  created: string
  onCopied: () => void
}

export function InstanceBox({
  host,
  issuer,
  version,
  offer,
  offerSpec,
  runsOn,
  created,
  onCopied,
}: InstanceBoxProps) {
  return (
    <Box title='Instance'>
      <RowList
        rows={[
          {
            label: 'Provider',
            value: (
              <span className='flex items-center'>
                <FerrisKeyMark size={18} />
                FerrisKey
              </span>
            ),
          },
          { label: 'Endpoint', value: <CopyButton value={host} strong onCopied={onCopied} /> },
          {
            label: 'Issuer',
            value: (
              <CopyButton
                value={issuer}
                label={issuer.replace('https://', '')}
                strong
                onCopied={onCopied}
              />
            ),
          },
          {
            label: 'Version',
            value: (
              <>
                <span className='font-mono'>{version}</span> <Tag tone='br'>0.9.2 available</Tag>
              </>
            ),
          },
          {
            label: 'Offer',
            value: (
              <>
                {offer}
                <span className='block text-[12.5px]/[18px] text-subtle'>{offerSpec}</span>
              </>
            ),
          },
          {
            label: 'Runs on',
            value: (
              <>
                Dedicated · <span className='font-mono'>{runsOn}</span>
              </>
            ),
          },
          { label: 'Created', value: created },
        ]}
      />
    </Box>
  )
}

export function QuotasBox({ items, link }: { items: MeterItem[]; link: ReactNode }) {
  return (
    <Box title='Quotas' actions={link}>
      <Meters items={items} />
    </Box>
  )
}

export function ActivityBox({ items, link }: { items: TimelineItem[]; link: ReactNode }) {
  return (
    <Box title='Activity' actions={link}>
      <Timeline items={items} />
    </Box>
  )
}
