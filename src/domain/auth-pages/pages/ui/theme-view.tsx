import { Callout, Field, Tag } from '@/components/mockup'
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
  MODE_SURFACES,
  PRIMARY_SWATCHES,
  RADIUS_OPTIONS,
  SURFACE_SWATCHES,
  isFontKey,
} from '../../data/theme'
import { normaliseHex, paletteView } from '../../adapters/theme'
import type { AuthTheme, BlockNode, Palette, ThemeMode } from '../../types'
import { AuthPageThumb } from './auth-page'
import { Swatches } from './swatches'

type ThemeViewProps = {
  theme: AuthTheme
  loginTree: BlockNode[]
  pagesDest: Target
  dirty: boolean
  saving: boolean
  darkUnsupportedBy?: string
  onPatch: (patch: Partial<AuthTheme>) => void
  onMode: (mode: ThemeMode) => void
  onDiscard: () => void
  onSave: () => void
}

const dots = ['a', 'b', 'c']

export function ThemeView({
  theme,
  loginTree,
  pagesDest,
  dirty,
  saving,
  darkUnsupportedBy,
  onPatch,
  onMode,
  onDiscard,
  onSave,
}: ThemeViewProps) {
  const editsDark = theme.mode === 'dark' && theme.dark !== null
  const viewed: Palette = editsDark && theme.dark ? theme.dark : theme
  const hideColours = theme.mode === 'dark' && theme.dark === null
  const patchColours = (patch: Partial<Palette>) => {
    const checked: Partial<Palette> = {}
    for (const key of ['c', 'bg', 'card', 'text'] as const) {
      const value = patch[key]
      if (value !== undefined) checked[key] = normaliseHex(value) ?? value
    }
    if (editsDark && theme.dark) onPatch({ dark: { ...theme.dark, ...checked } })
    else onPatch(checked)
  }
  return (
    <>
      <div className='mb-5 flex flex-wrap items-center gap-2'>
        <p className='m-0 mr-auto flex items-center gap-2 text-13 text-muted-foreground'>
          Colours, corners and font of every page of this theme.
          {saving ? (
            <Tag tone='br'>Saving…</Tag>
          ) : dirty ? (
            <Tag tone='wa'>Unsaved</Tag>
          ) : (
            <Tag tone='ok'>Saved</Tag>
          )}
        </p>
        <Button variant='ghost' disabled={!dirty || saving} onClick={onDiscard}>
          Discard
        </Button>
        <Button variant='pri' disabled={!dirty || saving} onClick={onSave}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
      <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-6 max-md:grid-cols-1'>
        <div>
          <Field label='Palette'>
            <Segmented
              value={theme.mode}
              onValueChange={onMode}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </Field>
          {theme.mode === 'dark' && darkUnsupportedBy ? (
            <Callout tone='wa' icon='tri' className='mb-3'>
              The dark palette applies from FerrisKey 0.12.0. This deployment runs{' '}
              {darkUnsupportedBy}.
            </Callout>
          ) : null}
          {hideColours ? (
            <Callout
              tone='neutral'
              icon='info'
              className='mb-3'
              actions={
                <Button
                  size='sm'
                  onClick={() => onPatch({ dark: { ...MODE_SURFACES.dark, c: theme.c } })}
                >
                  Add dark palette
                </Button>
              }
            >
              This theme has no dark palette. Visitors whose system is dark see the light colours.
            </Callout>
          ) : (
            <>
              <Field label='Primary colour'>
                <Swatches
                  label='Primary colour'
                  colours={PRIMARY_SWATCHES}
                  value={viewed.c}
                  onPick={(c) => patchColours({ c })}
                  custom
                />
              </Field>
              <Field label='Page background'>
                <Swatches
                  label='Page background'
                  colours={BACKGROUND_SWATCHES[theme.mode]}
                  value={viewed.bg}
                  onPick={(bg) => patchColours({ bg })}
                  custom
                />
              </Field>
              <Field label='Card background'>
                <Swatches
                  label='Card background'
                  colours={SURFACE_SWATCHES[theme.mode]}
                  value={viewed.card}
                  onPick={(card) => patchColours({ card })}
                  custom
                />
              </Field>
              <Field label='Text colour'>
                <Swatches
                  label='Text colour'
                  colours={SURFACE_SWATCHES[theme.mode]}
                  value={viewed.text}
                  onPick={(text) => patchColours({ text })}
                  custom
                />
              </Field>
              {editsDark ? (
                <Button
                  variant='outlineDanger'
                  className='mb-3'
                  onClick={() => onPatch({ dark: null })}
                >
                  Remove dark palette
                </Button>
              ) : null}
            </>
          )}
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
            The layout of each page lives in the <b className='font-medium'>Pages</b> tab.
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
          <AuthPageThumb tree={loginTree} theme={paletteView(theme)} width={1000} height={760} />
        </div>
      </div>
    </>
  )
}
