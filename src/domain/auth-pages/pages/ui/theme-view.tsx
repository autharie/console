import { Callout, Field, PageHeader } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import {
  BACKGROUND_SWATCHES,
  FONTS,
  PREVIEW_URL,
  PRIMARY_SWATCHES,
  RADIUS_OPTIONS,
  isFontKey,
} from '../../data/theme'
import type { AuthTheme, BlockNode, ThemeMode } from '../../types'
import { AuthPageThumb } from './auth-page'
import { Swatches } from './swatches'

type ThemeViewProps = {
  theme: AuthTheme
  loginTree: BlockNode[]
  pagesDest: Target
  onPatch: (patch: Partial<AuthTheme>) => void
  onMode: (mode: ThemeMode) => void
  onDiscard: () => void
  onPublish: () => void
}

const dots = ['a', 'b', 'c']

export function ThemeView({
  theme,
  loginTree,
  pagesDest,
  onPatch,
  onMode,
  onDiscard,
  onPublish,
}: ThemeViewProps) {
  return (
    <>
      <PageHeader
        title='Theme'
        description='Colours, corners and font of every authentication page. Changes apply when you publish.'
        actions={
          <>
            <Button variant='ghost' onClick={onDiscard}>
              Discard
            </Button>
            <Button variant='pri' onClick={onPublish}>
              Publish theme
            </Button>
          </>
        }
      />
      <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-6 max-md:grid-cols-1'>
        <div>
          <Field label='Mode'>
            <Segmented
              value={theme.mode}
              onValueChange={onMode}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </Field>
          <Field label='Primary colour'>
            <Swatches
              label='Primary colour'
              colours={PRIMARY_SWATCHES}
              value={theme.c}
              onPick={(c) => onPatch({ c })}
            />
          </Field>
          <Field label='Page background'>
            <Swatches
              label='Page background'
              colours={BACKGROUND_SWATCHES[theme.mode]}
              value={theme.bg}
              onPick={(bg) => onPatch({ bg })}
            />
          </Field>
          <Field label='Corner radius'>
            <Segmented
              value={String(theme.radius)}
              onValueChange={(value) => onPatch({ radius: Number(value) })}
              options={RADIUS_OPTIONS.map(([radius, label]) => ({ value: String(radius), label }))}
            />
          </Field>
          <Field label='Font'>
            <Select
              value={theme.font}
              onValueChange={(font) => {
                if (isFontKey(font)) onPatch({ font })
              }}
            >
              <SelectTrigger aria-label='Font'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONTS.map((font) => (
                  <SelectItem key={font.key} value={font.key}>
                    {font.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Callout
            tone='neutral'
            icon='info'
            className='mt-2'
            actions={
              <NavLink dest={pagesDest} className={cn(buttonVariants({ size: 'sm' }))}>
                Edit pages
              </NavLink>
            }
          >
            The layout of each page lives in <b className='font-medium'>Pages</b>.
          </Callout>
        </div>
        <div
          aria-label='Preview'
          className='sticky top-[68px] overflow-hidden rounded-lg border border-border'
        >
          <div className='flex items-center gap-1.5 overflow-hidden border-b border-border bg-surface px-3 py-2 font-mono text-[11.5px]/4 whitespace-nowrap text-subtle'>
            {dots.map((d) => (
              <i key={d} className='size-2 flex-none rounded-full bg-track' />
            ))}
            <span className='ml-2'>{PREVIEW_URL}</span>
          </div>
          <AuthPageThumb tree={loginTree} theme={theme} width={1000} height={760} />
        </div>
      </div>
    </>
  )
}
