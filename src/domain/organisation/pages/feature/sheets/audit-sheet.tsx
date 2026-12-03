import { useAudit } from '@/api/organisation.api'
import { Box, CopyButton, RowList, SectionTitle } from '@/components/mockup'
import { SheetFrame, toast } from '@/components/mockup/layer'

import { CloseOnlyFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '../use-sheet-param'

export function AuditSheet({ id }: { id: string }) {
  useClearSheetOnClose(sheetKey('audit', id))
  const events = useAudit().data
  const index = events?.findIndex((e) => e.id === id) ?? -1
  const event = events?.[index]
  if (!event) return <SheetFrame title='Event' footer={<CloseOnlyFooter />} />

  const payload = {
    id: `evt_${9012 + index}`,
    action: event.action,
    actor: event.actor,
    target: event.target,
    source: event.source,
    time: `${event.time}, 2026`,
  }

  return (
    <SheetFrame
      title={<code className='font-mono text-[13px]'>{event.action}</code>}
      footer={<CloseOnlyFooter />}
    >
      <Box>
        <RowList
          rows={[
            { label: 'Time', value: event.time },
            { label: 'Actor', value: event.actor },
            { label: 'Target', value: event.target },
            { label: 'Source', value: event.source },
            {
              label: 'Request ID',
              value: (
                <CopyButton
                  value={`req_${4810 + index}b2f`}
                  strong
                  onCopied={() => toast('Copied')}
                />
              ),
            },
          ]}
        />
      </Box>
      <SectionTitle title='Event' />
      <pre className='m-0 overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-[12.5px] leading-5'>
        {JSON.stringify(payload, null, 2)}
      </pre>
    </SheetFrame>
  )
}
