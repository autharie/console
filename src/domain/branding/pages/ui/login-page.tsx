import { Field, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { BACKGROUND_COLOURS, PRIMARY_COLOURS } from '../../data/login'
import type { LoginTheme } from '../../types'
import { LoginPreview } from './login-preview'

type LoginPageProps = {
  draft: LoginTheme
  publishing: boolean
  onColor: (color: string) => void
  onBackground: (color: string) => void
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
  onDiscard,
  onPublish,
}: LoginPageProps) {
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
          <Field label='Primary colour'>
            <Swatches
              colours={PRIMARY_COLOURS}
              value={draft.color}
              onPick={onColor}
              name='Colour'
            />
          </Field>
          <Field label='Background'>
            <Swatches
              colours={BACKGROUND_COLOURS}
              value={draft.background}
              onPick={onBackground}
              name='Background'
            />
          </Field>
        </div>
        <LoginPreview theme={draft} />
      </div>
    </>
  )
}
