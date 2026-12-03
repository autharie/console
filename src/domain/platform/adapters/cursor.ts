export type CursorPage<T> = { data: T[]; next_cursor?: string | null }

const MAX_PAGES = 100

export async function collectAll<T>(
  fetchPage: (cursor: string | undefined) => Promise<CursorPage<T>>
): Promise<T[]> {
  const rows: T[] = []
  let cursor: string | undefined
  for (let i = 0; i < MAX_PAGES; i += 1) {
    const page = await fetchPage(cursor)
    rows.push(...page.data)
    const next = page.next_cursor ?? undefined
    if (!next || next === cursor) break
    cursor = next
  }
  return rows
}

export const flattenPages = <T>(pages: ReadonlyArray<CursorPage<T>>): T[] =>
  pages.flatMap((page) => page.data)

export const hasMorePages = (pages: ReadonlyArray<CursorPage<unknown>>): boolean =>
  Boolean(pages[pages.length - 1]?.next_cursor)

export const pagedTotal = (loaded: number, hasMore: boolean): number => loaded + (hasMore ? 1 : 0)

export const needsNextPage = (
  page: number,
  pageSize: number,
  loaded: number,
  hasMore: boolean
): boolean => hasMore && page * pageSize > loaded
