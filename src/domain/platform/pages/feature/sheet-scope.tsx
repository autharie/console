import type { ReactNode } from 'react'

import { useDropSheetOnClose } from './use-url-sheet'

export function SheetScope({ children }: { children: ReactNode }) {
  useDropSheetOnClose()
  return <>{children}</>
}
