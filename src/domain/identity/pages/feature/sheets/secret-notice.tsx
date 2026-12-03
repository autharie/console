import { CopyButton } from '@/components/mockup'
import { DialogText, infoDialog, toast } from '@/components/mockup/layer'

import { Mono } from '../../ui/form'

export function secretNotice(secret: string) {
  infoDialog(
    'Copy the signing secret now',
    <>
      <DialogText>
        It is shown once. Use it to check the <Mono>Autharie-Signature</Mono> header.
      </DialogText>
      <CopyButton value={secret} strong onCopied={() => toast('Copied')} />
    </>
  )
}
