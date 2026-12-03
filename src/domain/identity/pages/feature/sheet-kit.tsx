import type { ReactNode } from 'react'

import { Spacer } from '../ui/form'
import { useBindIdentityClient } from '@/api/identity.api'
import { SheetFrame, closeLayer } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { useSheetScope } from './url'

type SheetShellProps = {
  sheetKey: string
  syncUrl?: boolean
  title: ReactNode
  footer?: ReactNode
  children?: ReactNode
}

export function SheetShell({ sheetKey, syncUrl, title, footer, children }: SheetShellProps) {
  useBindIdentityClient()
  useSheetScope(sheetKey, syncUrl)
  return (
    <SheetFrame title={title} footer={footer}>
      {children}
    </SheetFrame>
  )
}

type SubmitFooterProps = {
  label: string
  onSubmit: () => void
  left?: ReactNode
  variant?: 'pri' | 'danger'
  disabled?: boolean
}

export function SubmitFooter({
  label,
  onSubmit,
  left,
  variant = 'pri',
  disabled,
}: SubmitFooterProps) {
  return (
    <>
      {left}
      <Spacer />
      <Button variant='ghost' onClick={closeLayer}>
        Cancel
      </Button>
      <Button variant={variant} disabled={disabled} onClick={onSubmit}>
        {label}
      </Button>
    </>
  )
}

export function CloseFooter({ left }: { left?: ReactNode }) {
  return (
    <>
      {left}
      <Spacer />
      <Button onClick={closeLayer}>Close</Button>
    </>
  )
}
