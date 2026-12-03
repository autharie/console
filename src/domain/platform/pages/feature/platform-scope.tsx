import type { ReactNode } from 'react'

import { useBindPlatformClient } from '@/api/platform.api'

export function PlatformScope({ children }: { children: ReactNode }) {
  useBindPlatformClient()
  return <>{children}</>
}
