import { useEffect } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'

import { dropUndefined } from '@/lib/search'

import { activeSheetKey, setActiveSheetKey } from './active-sheet'

type Raw = Record<string, unknown>

export function SheetUrlGuard({ sheetKey }: { sheetKey: string }) {
  const navigate = useNavigate()
  const router = useRouter()
  useEffect(() => {
    setActiveSheetKey(sheetKey)
    if ((router.state.location.search as Raw).sheet !== sheetKey) {
      void navigate({
        to: '.',
        replace: true,
        search: ((prev: Raw) => ({ ...prev, sheet: sheetKey })) as never,
      })
    }
    return () => {
      if (activeSheetKey() === sheetKey) setActiveSheetKey(null)
      setTimeout(() => {
        if (activeSheetKey() === null && (router.state.location.search as Raw).sheet === sheetKey) {
          void navigate({
            to: '.',
            replace: true,
            search: ((prev: Raw) => dropUndefined({ ...prev, sheet: undefined })) as never,
          })
        }
      }, 0)
    }
  }, [sheetKey, navigate, router])
  return null
}
