import { useCallback, useEffect, useMemo } from 'react'
import { useRouter, useRouterState, useSearch } from '@tanstack/react-router'

import { closeLayer, openSheetByKey } from '@/components/mockup/layer'
import { go, isSpaceRoute, realmPath, useRoute, withSearch } from '@/lib/nav'
import { dropUndefined } from '@/lib/search'

import type { Raw } from './search'

type UpdateOptions = { replace?: boolean; resetPage?: boolean }

let sheetPushed = false

function useSearchNav() {
  const route = useRoute()
  const router = useRouter()
  return useCallback(
    (next: (live: Raw) => Raw, replace: boolean) => {
      if (!isSpaceRoute(route)) return
      const merged: Record<string, string> = {}
      for (const [key, value] of Object.entries(next(router.state.location.search as Raw))) {
        if (typeof value === 'string' && value) merged[key] = value
        else if (typeof value === 'number') merged[key] = String(value)
      }
      const tail = [route.p, route.sub].filter(Boolean).join('/')
      go(withSearch(realmPath(route.orgId, route.deploymentId, route.realmId, tail), merged), {
        replace,
      })
    },
    [route, router]
  )
}

export function useSearchState<T extends object>(parse: (raw: Raw) => T) {
  const raw = useSearch({ strict: false }) as Raw
  const nav = useSearchNav()
  const search = useMemo(() => parse(raw), [parse, raw])
  const update = useCallback(
    (patch: Partial<T>, options: UpdateOptions = {}) => {
      const opensSheet = (patch as Raw).sheet !== undefined
      const hadSheet = raw.sheet !== undefined
      if (opensSheet && !hadSheet && !options.replace) sheetPushed = true
      nav(
        (live) =>
          dropUndefined({
            ...parse(live),
            ...(options.resetPage ? { page: undefined } : {}),
            ...patch,
          }) as Raw,
        options.replace ?? (opensSheet && hadSheet)
      )
    },
    [nav, parse, raw]
  )
  return [search, update] as const
}

export function useOnPage(segment: string) {
  return useRouterState({ select: (s) => s.location.pathname.endsWith(`/${segment}`) })
}

let activeKey: string | null = null

export const activeSheetKey = () => activeKey

export function useSheetScope(sheetKey: string, syncUrl = true) {
  const nav = useSearchNav()
  const router = useRouter()
  useEffect(() => {
    activeKey = sheetKey
    const current = (router.state.location.search as Raw).sheet
    if (syncUrl && current !== sheetKey) {
      nav((live) => ({ ...live, sheet: sheetKey }), true)
    }
    return () => {
      if (activeKey === sheetKey) activeKey = null
      if (!syncUrl) return
      setTimeout(() => {
        if (activeKey === null && (router.state.location.search as Raw).sheet === sheetKey) {
          if (sheetPushed) {
            sheetPushed = false
            router.history.back()
          } else {
            nav((live) => dropUndefined({ ...live, sheet: undefined }), true)
          }
        }
      }, 0)
    }
  }, [sheetKey, syncUrl, nav, router])
}

export function useSheetFromUrl(sheet: string | undefined) {
  useEffect(() => {
    if (sheet) {
      if (activeKey !== sheet) openSheetByKey(sheet)
    } else {
      sheetPushed = false
      if (activeKey) closeLayer()
    }
  }, [sheet])
}
