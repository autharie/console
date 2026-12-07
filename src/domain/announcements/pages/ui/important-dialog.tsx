import type { MouseEvent } from 'react'

import { Button } from '@/components/ui/button'
import { DialogFooter, DialogTitle } from '@/components/ui/dialog'

import type { CardAction, CardContent } from '../../card'
import { AnnouncementCard } from './announcement-card'

type Props = {
  content: CardContent
  onAction: (action: CardAction, event: MouseEvent<HTMLAnchorElement>) => void
  onClose: () => void
}

export function ImportantDialog({ content, onAction, onClose }: Props) {
  return (
    <>
      <DialogTitle className='sr-only'>{content.title}</DialogTitle>
      <div className='max-h-[calc(84vh-140px)] overflow-y-auto'>
        <AnnouncementCard content={content} onAction={onAction} />
      </div>
      <DialogFooter className='flex-nowrap'>
        <Button data-autofocus onClick={onClose}>
          Close
        </Button>
      </DialogFooter>
    </>
  )
}
