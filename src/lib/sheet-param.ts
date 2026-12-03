import { useCallback, useEffect, useRef } from 'react'
import { useRouter, useSearch } from '@tanstack/react-router'

import { closeLayer, openSheetByKey } from '@/components/mockup/layer'

import { parseListSearch } from '@/lib/search'

type AppRouter = ReturnType<typeof useRouter>

const mounted = new Map<string, number>()
const pushed = { current: false }

export const sheetKey = (name: string, arg = '') => (arg ? `${name}:${arg}` : name)

function writeSearch(
  router: AppRouter,
  patch: (search: Record<string, unknown>) => unknown[][],
  replace: boolean
) {
  const { pathname, search } = router.state.location
  const entries = patch(search).map(([name, value]) => [String(name), String(value)])
  const query = new URLSearchParams(entries).toString()
  const href = query ? `${pathname}?${query}` : pathname
  if (replace) router.history.replace(href)
  else router.history.push(href)
}

function dropSheetParam(key: string, router: AppRouter) {
  if (router.state.location.search.sheet !== key) return
  if (pushed.current) {
    pushed.current = false
    router.history.back()
    return
  }
  writeSearch(router, (s) => Object.entries(s).filter(([name]) => name !== 'sheet'), true)
}

export function useClearSheetOnClose(key: string) {
  const router = useRouter()
  useEffect(() => {
    mounted.set(key, (mounted.get(key) ?? 0) + 1)
    return () => {
      mounted.set(key, (mounted.get(key) ?? 1) - 1)
      setTimeout(() => {
        if (!mounted.get(key)) dropSheetParam(key, router)
      }, 0)
    }
  }, [key, router])
}

export function useOpenSheet() {
  const router = useRouter()
  return useCallback(
    (key: string) => {
      const current = router.state.location.search.sheet
      if (current === key) return
      const replace = Boolean(current)
      if (!replace) pushed.current = true
      writeSearch(router, (s) => Object.entries({ ...s, sheet: key }), replace)
    },
    [router]
  )
}

export function useSheetFromUrl(allowed: ReadonlyArray<string>) {
  const search = parseListSearch(useSearch({ strict: false }))
  const previous = useRef<string | undefined>(undefined)
  useEffect(() => {
    const wasOpen = previous.current
    previous.current = search.sheet
    if (!search.sheet) {
      pushed.current = false
      if (wasOpen) closeLayer()
      return
    }
    const name = search.sheet.split(':')[0]
    if (allowed.includes(name)) openSheetByKey(search.sheet)
  }, [search.sheet, allowed])
}
