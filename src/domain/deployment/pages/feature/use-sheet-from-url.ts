import { useEffect } from 'react'

import { openSheetByKey } from '@/components/mockup/layer'

import { activeSheetKey } from './active-sheet'

export function useSheetFromUrl(sheet: string | undefined) {
  useEffect(() => {
    if (sheet && activeSheetKey() !== sheet) openSheetByKey(sheet)
  }, [sheet])
}
