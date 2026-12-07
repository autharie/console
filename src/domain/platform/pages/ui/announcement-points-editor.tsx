import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from 'lucide-react'

import type { Schemas } from '@/api/api.client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ICONS, ICON_LABEL } from '@/domain/announcements/card'
import {
  MAX_POINTS,
  movePoint,
  newPoint,
  pointField,
  type FieldErrors,
  type PointDraft,
} from '@/domain/announcements/form'
import { POINT_ICON } from '@/domain/announcements/pages/ui/point-icons'

type Props = {
  points: PointDraft[]
  errors: FieldErrors
  onChange: (points: PointDraft[]) => void
}

function FieldError({ children }: { children: string | undefined }) {
  if (!children) return null
  return (
    <span role='alert' className='text-12-5 leading-5 text-er'>
      {children}
    </span>
  )
}

export function AnnouncementPointsEditor({ points, errors, onChange }: Props) {
  const update = (index: number, patch: Partial<PointDraft>) =>
    onChange(points.map((point, at) => (at === index ? { ...point, ...patch } : point)))

  return (
    <div className='grid gap-3'>
      {points.map((point, index) => {
        const place = index + 1
        const titleError = errors[pointField(index, 'title')]
        const textError = errors[pointField(index, 'text')]
        return (
          <div key={point.key} className='grid gap-2 rounded-md border border-border p-3'>
            <div className='flex items-center gap-1'>
              <Select
                value={point.icon}
                onValueChange={(icon) => update(index, { icon: icon as Schemas.AnnouncementIcon })}
              >
                <SelectTrigger size='sm' aria-label={`Point ${place} icon`} className='w-40'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ICONS.map((icon) => {
                    const Glyph = POINT_ICON[icon]
                    return (
                      <SelectItem key={icon} value={icon}>
                        <span className='inline-flex items-center gap-2'>
                          <Glyph aria-hidden className='size-4' />
                          {ICON_LABEL[icon]}
                        </span>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              <span className='flex-1' />
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label={`Move point ${place} up`}
                disabled={index === 0}
                onClick={() => onChange(movePoint(points, index, -1))}
              >
                <ArrowUpIcon aria-hidden />
              </Button>
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label={`Move point ${place} down`}
                disabled={index === points.length - 1}
                onClick={() => onChange(movePoint(points, index, 1))}
              >
                <ArrowDownIcon aria-hidden />
              </Button>
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label={`Remove point ${place}`}
                onClick={() => onChange(points.filter((_, at) => at !== index))}
              >
                <Trash2Icon aria-hidden />
              </Button>
            </div>
            <Input
              aria-label={`Point ${place} title`}
              placeholder='What changed, in a few words'
              value={point.title}
              aria-invalid={titleError ? true : undefined}
              onChange={(e) => update(index, { title: e.target.value })}
            />
            <FieldError>{titleError}</FieldError>
            <Textarea
              aria-label={`Point ${place} text`}
              placeholder='One or two sentences. Line breaks are kept.'
              className='min-h-16'
              value={point.text}
              aria-invalid={textError ? true : undefined}
              onChange={(e) => update(index, { text: e.target.value })}
            />
            <FieldError>{textError}</FieldError>
          </div>
        )
      })}
      <FieldError>{errors.points}</FieldError>
      <div className='flex items-center gap-3'>
        <Button
          size='sm'
          disabled={points.length >= MAX_POINTS}
          onClick={() => onChange([...points, newPoint()])}
        >
          <PlusIcon aria-hidden />
          Add point
        </Button>
        <span className='text-12-5 text-subtle'>
          {points.length} of {MAX_POINTS}
        </span>
      </div>
    </div>
  )
}
