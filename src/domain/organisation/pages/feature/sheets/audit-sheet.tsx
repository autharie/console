import { useAudit } from '@/api/organisation.api'
import { Box, CopyButton, RowList, SectionTitle } from '@/components/mockup'
import { SheetFrame, toast } from '@/components/mockup/layer'

import { auditPayload } from '../../../adapters/audit'
import { CloseOnlyFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { useOrgId } from '../use-org-id'

export function AuditSheet({ id }: { id: string }) {
  useClearSheetOnClose(sheetKey('audit', id))
  const orgId = useOrgId()
  const event = useAudit(orgId).data?.find((e) => e.id === id)
  if (!event) return <SheetFrame title='Event' footer={<CloseOnlyFooter />} />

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
              value: <CopyButton value={event.id} strong onCopied={() => toast('Copied')} />,
            },
          ]}
        />
      </Box>
      <SectionTitle title='Event' />
      <pre className='m-0 overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-[12.5px] leading-5'>
        {JSON.stringify(auditPayload(event), null, 2)}
      </pre>
    </SheetFrame>
  )
}
