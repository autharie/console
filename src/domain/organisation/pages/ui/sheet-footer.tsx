import type { ReactNode } from 'react'

import { closeLayer } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

type SheetFooterProps = {
  confirmLabel: string
  onConfirm: () => void
  danger?: boolean
  left?: ReactNode
}

export function SheetFooter({ confirmLabel, onConfirm, danger, left }: SheetFooterProps) {
  return (
    <>
      {left}
      <span className='flex-1' />
      <Button variant='ghost' onClick={closeLayer}>
        Cancel
      </Button>
      <Button variant={danger ? 'danger' : 'pri'} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </>
  )
}

export function CloseOnlyFooter({ left }: { left?: ReactNode }) {
  return (
    <>
      {left}
      <span className='flex-1' />
      <Button onClick={closeLayer}>Close</Button>
    </>
  )
}
