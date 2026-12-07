import { useState, type ComponentType, type MouseEvent } from 'react'
import {
  BellIcon,
  CalendarIcon,
  ChartColumnIcon,
  ConstructionIcon,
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
  TrendingUpIcon,
  UsersIcon,
  WrenchIcon,
  ZapIcon,
} from 'lucide-react'

import type { Schemas } from '@/api/api.client'
import { Tag, type TagTone } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { CATEGORY_LABEL, type CardAction, type CardContent } from '../../card'

type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>

const POINT_ICON: Record<Schemas.AnnouncementIcon, IconComponent> = {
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

const CATEGORY: Record<
  Schemas.AnnouncementCategory,
  { tone: TagTone | undefined; icon: IconComponent; header: string }
> = {
  new: { tone: 'br', icon: SparklesIcon, header: 'from-brand-soft text-brand' },
  improvement: { tone: 'ok', icon: TrendingUpIcon, header: 'from-ok-soft text-ok' },
  fix: { tone: 'wa', icon: WrenchIcon, header: 'from-wa-soft text-wa' },
  maintenance: {
    tone: undefined,
    icon: ConstructionIcon,
    header: 'from-muted text-muted-foreground',
  },
}

type Props = {
  content: CardContent
  onAction?: (action: CardAction, event: MouseEvent<HTMLAnchorElement>) => void
}

export function AnnouncementCard({ content, onAction }: Props) {
  const { title, category, imageUrl, date, points, action } = content
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const look = CATEGORY[category]
  const CategoryIcon = look.icon

  return (
    <article className='overflow-hidden rounded-lg border border-border bg-background'>
      {imageUrl && failedImage !== imageUrl ? (
        <img
          src={imageUrl}
          alt=''
          loading='lazy'
          className='block aspect-[16/7] w-full bg-muted object-cover'
          onError={() => setFailedImage(imageUrl)}
        />
      ) : (
        <div
          className={cn('grid h-24 place-items-center bg-linear-to-br to-background', look.header)}
        >
          <CategoryIcon aria-hidden className='size-8' />
        </div>
      )}
      <div className='p-4'>
        <div className='flex items-center gap-2'>
          <Tag tone={look.tone}>{CATEGORY_LABEL[category]}</Tag>
          <time className='ml-auto font-mono text-xs whitespace-nowrap text-subtle'>{date}</time>
        </div>
        <h3 className='m-0 mt-2.5 text-[15px] font-medium [overflow-wrap:anywhere]'>{title}</h3>
        <ul className='m-0 mt-3 grid list-none gap-3 p-0'>
          {points.map((point, index) => {
            const PointIcon = POINT_ICON[point.icon] ?? SparklesIcon
            return (
              <li key={index} className='flex gap-3'>
                <span className='grid size-8 flex-none place-items-center rounded-md bg-muted text-muted-foreground'>
                  <PointIcon aria-hidden className='size-4' />
                </span>
                <div className='min-w-0'>
                  <p className='m-0 text-13 font-medium [overflow-wrap:anywhere]'>{point.title}</p>
                  <p className='m-0 mt-0.5 text-13 whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]'>
                    {point.text}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
        {action ? (
          <Button asChild variant='pri' className='mt-4 w-full'>
            <a
              href={action.href}
              {...(action.target ? {} : { target: '_blank', rel: 'noreferrer noopener' })}
              onClick={(event) => onAction?.(action, event)}
            >
              {action.label}
            </a>
          </Button>
        ) : null}
      </div>
    </article>
  )
}
