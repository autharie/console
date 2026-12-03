import { useCallback, useEffect, useRef } from 'react'
import { useRouter } from '@tanstack/react-router'

import { closeLayer, openSheetByKey } from '@/components/mockup/layer'
import { useSearchNav } from '@/lib/search-nav'

const mounted = { count: 0 }
const pushed = { current: false }

export function useUrlSheet(sheet: string | undefined) {
  const previous = useRef<string | undefined>(undefined)
  useEffect(() => {
    const wasOpen = previous.current
    previous.current = sheet
    if (!sheet) {
      pushed.current = false
      if (wasOpen) closeLayer()
      return
    }
    openSheetByKey(sheet)
  }, [sheet])
}

export function useOpenSheet() {
  const router = useRouter()
  const navigate = useSearchNav()
  return useCallback(
    (key: string) => {
      const current = router.state.location.search.sheet
      if (current === key) return
      const replace = Boolean(current)
      if (!replace) pushed.current = true
      navigate({ sheet: key }, { replace })
    },
    [router, navigate]
  )
}

export function useDropSheetOnClose() {
  const router = useRouter()
  const navigate = useSearchNav()
  const latest = useRef(navigate)

  useEffect(() => {
    latest.current = navigate
  })

  useEffect(() => {
    mounted.count += 1
    return () => {
      mounted.count -= 1
      setTimeout(() => {
        if (mounted.count > 0 || router.state.location.search.sheet === undefined) return
        if (pushed.current) {
          pushed.current = false
          router.history.back()
          return
        }
        latest.current({ sheet: undefined }, { replace: true })
      }, 0)
    }
  }, [router])
}
