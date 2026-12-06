import type { IssuedAccess } from '@/api/deployment.api'
import { Box, CopyButton, Icon, RowList } from '@/components/mockup'
import { DialogText, infoDialog, toast } from '@/components/mockup/layer'
import type { AdminAccount } from '@/domain/deployment/logic/admin-account'

const copyRow = (label: string, value: string) => ({
  label,
  value: <CopyButton value={value} strong onCopied={() => toast('Copied')} />,
})

export function showAdminAccess(
  title: string,
  access: Pick<IssuedAccess, 'clientId' | 'clientSecret'>
) {
  infoDialog(
    title,
    <>
      <DialogText>
        A confidential client for the FerrisKey API, signed in with the client credentials grant. It
        is not an account for the admin console. It stays valid until you issue a new one, which
        replaces it.
      </DialogText>
      <Box>
        <RowList
          rows={[
            copyRow('Client ID', access.clientId),
            copyRow('Client secret', access.clientSecret),
          ]}
        />
      </Box>
    </>
  )
}

export function showAdminAccount(account: AdminAccount, consoleUrl: string) {
  infoDialog(
    'Your admin account',
    <>
      <DialogText>
        Sign in to the FerrisKey admin console, realm master, with this account. The password is
        temporary: you choose your own at the first sign-in. It is shown only now.
      </DialogText>
      <Box>
        <RowList
          rows={[
            ...(consoleUrl
              ? [
                  {
                    label: 'Admin console',
                    value: (
                      <a
                        href={consoleUrl}
                        target='_blank'
                        rel='noreferrer'
                        className='inline-flex items-center gap-1 font-medium hover:text-brand'
                      >
                        {consoleUrl.replace('https://', '')} <Icon name='ext' />
                      </a>
                    ),
                  },
                ]
              : []),
            copyRow('Username', account.username),
            copyRow('Temporary password', account.password),
          ]}
        />
      </Box>
    </>
  )
}
