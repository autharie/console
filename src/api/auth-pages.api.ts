import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { AuthPagesState, AuthTheme, PageDoc, PageTypeId } from '@/domain/auth-pages/types'

import * as db from './mock/auth-pages.db'

export const authPagesKeys = { all: ['auth-pages'] as const }

export const useAuthPages = () =>
  useQuery({ queryKey: authPagesKeys.all, queryFn: db.getAuthPages })

const touched = (state: AuthPagesState): AuthPagesState['live'] =>
  state.live === 'live' ? 'changed' : state.live

export const useUpdateTheme = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<AuthTheme>) => db.patchTheme(patch),
    onMutate: (patch) => {
      client.setQueryData<AuthPagesState>(authPagesKeys.all, (state) =>
        state ? { ...state, theme: { ...state.theme, ...patch }, live: touched(state) } : state
      )
    },
    onSettled: () => client.invalidateQueries({ queryKey: authPagesKeys.all }),
  })
}

export const useSavePage = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (vars: { type: PageTypeId; doc: PageDoc }) => db.savePage(vars.type, vars.doc),
    onSettled: () => client.invalidateQueries({ queryKey: authPagesKeys.all }),
  })
}

export const usePublishTheme = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => db.publishTheme(),
    onMutate: () => {
      client.setQueryData<AuthPagesState>(authPagesKeys.all, (state) =>
        state ? { ...state, live: 'live' } : state
      )
    },
    onSettled: () => client.invalidateQueries({ queryKey: authPagesKeys.all }),
  })
}
