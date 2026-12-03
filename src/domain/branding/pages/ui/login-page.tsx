import { Box, Field, PageHeader } from '@/components/mockup'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

import { BACKGROUND_COLOURS, LOGIN_METHODS, PRIMARY_COLOURS } from '../../data/login'
import type { LoginLayout, LoginMethodKey, LoginSettings } from '../../types'
import { LoginPreview } from './login-preview'

type LoginPageProps = {
  draft: LoginSettings
  publishing: boolean
  onColor: (color: string) => void
  onBackground: (color: string) => void
  onLayout: (layout: LoginLayout) => void
  onTitle: (title: string) => void
  onMethod: (key: LoginMethodKey, on: boolean) => void
  onLogo: (file: File) => void
  onDiscard: () => void
  onPublish: () => void
}

function Swatches({
  colours,
  value,
  onPick,
  name,
}: {
  colours: ReadonlyArray<string>
  value: string
  onPick: (colour: string) => void
  name: string
}) {
  return (
    <div className='flex flex-wrap gap-2'>
      {colours.map((c) => (
        <button
          key={c}
          type='button'
          aria-label={`${name} ${c}`}
          aria-pressed={c === value}
          onClick={() => onPick(c)}
          style={{ background: c }}
          className={cn(
            'size-7 cursor-pointer rounded-md border-2 p-0',
            c === value
              ? 'border-foreground shadow-[inset_0_0_0_2px_var(--background)]'
              : 'border-border'
          )}
        />
      ))}
    </div>
  )
}

export function LoginPage({
  draft,
  publishing,
  onColor,
  onBackground,
  onLayout,
  onTitle,
  onMethod,
  onLogo,
  onDiscard,
  onPublish,
}: LoginPageProps) {
  const { theme, methods } = draft
  return (
    <>
      <PageHeader
        title='Universal login'
        description='The sign-in page your users see. Changes apply when you publish.'
        actions={
          <>
            <Button variant='ghost' onClick={onDiscard}>
              Discard
            </Button>
            <Button variant='pri' disabled={publishing} onClick={onPublish}>
              Publish
            </Button>
          </>
        }
      />
      <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-6 max-[1100px]:grid-cols-1'>
        <div>
          <Field label='Logo'>
            <div className='flex items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3 text-13 text-muted-foreground'>
              <span
                className='grid size-9 place-items-center rounded-lg text-13 font-medium text-white'
                style={{ background: theme.color }}
              >
                AS
              </span>
              <span>
                {draft.logo}
                <br />
                <span className='text-subtle'>SVG or PNG, at least 128 px</span>
              </span>
              <span className='flex-1' />
              <label className={cn(buttonVariants({ size: 'sm' }), 'cursor-pointer')}>
                Replace
                <input
                  type='file'
                  accept='.svg,.png'
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) onLogo(file)
                  }}
                />
              </label>
            </div>
          </Field>
          <Field label='Primary colour'>
            <Swatches
              colours={PRIMARY_COLOURS}
              value={theme.color}
              onPick={onColor}
              name='Colour'
            />
          </Field>
          <Field label='Background'>
            <Swatches
              colours={BACKGROUND_COLOURS}
              value={theme.background}
              onPick={onBackground}
              name='Background'
            />
          </Field>
          <Field label='Layout'>
            <Segmented
              value={theme.layout}
              onValueChange={onLayout}
              options={[
                { value: 'card', label: 'Centred card' },
                { value: 'split', label: 'Split with brand panel' },
              ]}
            />
          </Field>
          <Field label={<label htmlFor='login-title'>Title</label>}>
            <Input id='login-title' value={theme.title} onChange={(e) => onTitle(e.target.value)} />
          </Field>
          <div className='mt-6 border-t border-border pt-5'>
            <h2 className='mb-1 text-[15px]/5 font-medium'>Sign-in methods</h2>
            <p className='mb-3 text-13 text-muted-foreground'>Shown in this order on the page.</p>
          </div>
          <Box>
            {LOGIN_METHODS.map(([key, label]) => (
              <div
                key={key}
                className='flex items-center justify-between gap-4 border-b border-border px-4 py-3.5 last:border-b-0'
              >
                <span>{label}</span>
                <Switch
                  checked={methods[key]}
                  aria-label={label}
                  onCheckedChange={(on) => onMethod(key, on)}
                />
              </div>
            ))}
          </Box>
        </div>
        <LoginPreview theme={theme} methods={methods} />
      </div>
    </>
  )
}
