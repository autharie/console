import { Box, CopyButton, RowList } from '@/components/mockup'
import { DialogText, infoDialog, toast } from '@/components/mockup/layer'
import type { IssuedAccess } from '@/api/deployment.api'

import { curlCommands, tokenUrlOf } from '../../adapters/admin-access'

export function showAdminAccess(
  title: string,
  access: Pick<IssuedAccess, 'clientId' | 'clientSecret'>,
  host?: string
) {
  const copied = () => toast('Copied')
  const commands = host ? curlCommands(host) : null
  infoDialog(
    title,
    <>
      <DialogText>
        Shown once. Store it in your secret manager now.
        {commands ? ' Use it to create your first admin user.' : ''}
      </DialogText>
      <Box>
        <RowList
          rows={[
            {
              label: 'Client ID',
              value: <CopyButton value={access.clientId} strong onCopied={copied} />,
            },
            {
              label: 'Client secret',
              value: <CopyButton value={access.clientSecret} strong onCopied={copied} />,
            },
            ...(host
              ? [
                  {
                    label: 'Token URL',
                    value: <CopyButton value={tokenUrlOf(host)} strong onCopied={copied} />,
                  },
                ]
              : []),
          ]}
        />
      </Box>
      {commands ? (
        <>
          <div className='mt-3 flex items-center justify-between gap-3 text-[13px] text-subtle'>
            <span className='whitespace-nowrap'>Create your first admin user</span>
            <CopyButton value={commands} label='Copy commands' onCopied={copied} />
          </div>
          <pre className='mt-1 max-h-60 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs whitespace-pre'>
            {commands}
          </pre>
        </>
      ) : null}
    </>
  )
}
