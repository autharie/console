import { Box, CopyButton, RowList } from '@/components/mockup'
import { DialogText, infoDialog, toast } from '@/components/mockup/layer'
import type { IssuedAccess } from '@/api/deployment.api'

export function showAdminAccess(
  title: string,
  access: Pick<IssuedAccess, 'clientId' | 'clientSecret'>
) {
  infoDialog(
    title,
    <>
      <DialogText>
        Use these to sign in to the FerrisKey admin console. They stay valid until you issue new
        ones, which replaces these.
      </DialogText>
      <Box>
        <RowList
          rows={[
            {
              label: 'Username',
              value: <CopyButton value={access.clientId} strong onCopied={() => toast('Copied')} />,
            },
            {
              label: 'Password',
              value: (
                <CopyButton value={access.clientSecret} strong onCopied={() => toast('Copied')} />
              ),
            },
          ]}
        />
      </Box>
    </>
  )
}
