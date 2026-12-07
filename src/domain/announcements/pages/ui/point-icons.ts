import type { ComponentType } from 'react'
import {
  BellIcon,
  CalendarIcon,
  ChartColumnIcon,
  FileTextIcon,
  ImageIcon,
  MapIcon,
  MessageSquareIcon,
  PlugIcon,
  RocketIcon,
  SettingsIcon,
  ShieldIcon,
  SparklesIcon,
  StarIcon,
  UsersIcon,
  WrenchIcon,
  ZapIcon,
} from 'lucide-react'

import type { Schemas } from '@/api/api.client'

export type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>

export const POINT_ICON: Record<Schemas.AnnouncementIcon, IconComponent> = {
  plug: PlugIcon,
  sparkles: SparklesIcon,
  rocket: RocketIcon,
  chart: ChartColumnIcon,
  bell: BellIcon,
  calendar: CalendarIcon,
  document: FileTextIcon,
  users: UsersIcon,
  shield: ShieldIcon,
  bolt: ZapIcon,
  image: ImageIcon,
  message: MessageSquareIcon,
  settings: SettingsIcon,
  map: MapIcon,
  wrench: WrenchIcon,
  star: StarIcon,
}
