import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'
import { targetHref, type Target } from '@/lib/nav'

import { resolveConsolePage, type PageIds } from './console-page'

/** `target` is where the console itself goes; without one the address opens in a new tab. */
export type CardAction = { label: string; href: string; target: Target | null }

export type CardContent = {
  title: string
  category: Schemas.AnnouncementCategory
  imageUrl: string | null
  date: string
  points: ReadonlyArray<Schemas.AnnouncementPoint>
  action: CardAction | null
}

export const CATEGORY_LABEL: Record<Schemas.AnnouncementCategory, string> = {
  new: 'New',
  improvement: 'Improvement',
  fix: 'Fix',
  maintenance: 'Maintenance',
}

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as ReadonlyArray<Schemas.AnnouncementCategory>

export const ICON_LABEL: Record<Schemas.AnnouncementIcon, string> = {
  sparkles: 'Sparkles',
  rocket: 'Rocket',
  star: 'Star',
  bolt: 'Bolt',
  plug: 'Plug',
  chart: 'Chart',
  bell: 'Bell',
  calendar: 'Calendar',
  document: 'Document',
  users: 'Users',
  shield: 'Shield',
  image: 'Image',
  message: 'Message',
  settings: 'Settings',
  map: 'Map',
  wrench: 'Wrench',
}

export const ICONS = Object.keys(ICON_LABEL) as ReadonlyArray<Schemas.AnnouncementIcon>

export function isHttpsUrl(value: string): boolean {
  if (!/^https:\/\//i.test(value)) return false
  try {
    return new URL(value).hostname !== ''
  } catch {
    return false
  }
}

export function toCardAction(
  action: Schemas.AnnouncementAction | null | undefined,
  here: PageIds
): CardAction | null {
  if (!action) return null
  if (action.target.kind === 'url') {
    return isHttpsUrl(action.target.url)
      ? { label: action.label, href: action.target.url, target: null }
      : null
  }
  const target = resolveConsolePage(action.target.page, here)
  return target ? { label: action.label, href: targetHref(target), target } : null
}

const IMAGE_PATH = /^\/announcement-images\/[0-9a-f]{32}$/

export function imageUrlOf(path: string | null | undefined, apiUrl: string): string | null {
  if (!path || !IMAGE_PATH.test(path)) return null
  return `${apiUrl.replace(/\/+$/, '')}${path}`
}

type Shown = Pick<
  Schemas.AnnouncementView,
  'title' | 'category' | 'image_path' | 'points' | 'action' | 'published_at' | 'created_at'
>

export const toCardContent = (announcement: Shown, here: PageIds, apiUrl: string): CardContent => ({
  title: announcement.title,
  category: announcement.category,
  imageUrl: imageUrlOf(announcement.image_path, apiUrl),
  date: formatShortDate(announcement.published_at ?? announcement.created_at),
  points: announcement.points,
  action: toCardAction(announcement.action, here),
})
