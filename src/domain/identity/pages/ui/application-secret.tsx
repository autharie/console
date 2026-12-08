import { useState } from 'react'

import { Callout, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { Card } from './detail-fields'

const PLACEHOLDER = '•'.repeat(32)

type SecretProps = {
  pending: boolean
  onReveal: () => Promise<string | null>
  onCopySecret: (secret: string) => void
}

export function ApplicationSecret({ pending, onReveal, onCopySecret }: SecretProps) {
  const [secret, setSecret] = useState<string | null>(null)
  const shown = secret !== null
  const toggle = async () => {
    if (shown) {
      setSecret(null)
      return
    }
    setSecret(await onReveal())
  }
  const copy = async () => {
    const value = secret ?? (await onReveal())
    if (value) onCopySecret(value)
  }
  return (
    <div className='flex max-w-[760px] flex-col gap-4'>
      <Card label='Client secret'>
        <div className='mb-1 flex items-center gap-2.5'>
          <h2 className='text-[15px] font-medium'>Client secret</h2>
          <Tag>client_secret_basic</Tag>
        </div>
        <p className='mb-3.5 max-w-[600px] text-13 leading-5 text-muted-foreground'>
          Your app&apos;s password. Keep it on your server, never in a browser or a mobile app.
        </p>
        <div className='flex flex-wrap items-center gap-2.5'>
          <code
            className={`min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2.5 font-mono text-[13px] ${shown ? '' : 'tracking-[0.12em]'}`}
          >
            {secret ?? PLACEHOLDER}
          </code>
          <Button
            type='button'
            aria-pressed={shown}
            aria-label={shown ? 'Hide client secret' : 'Reveal client secret'}
            disabled={pending}
            onClick={() => void toggle()}
          >
            {pending && !shown ? 'Revealing…' : shown ? 'Hide' : 'Reveal'}
          </Button>
          <Button
            type='button'
            aria-label='Copy client secret'
            disabled={pending}
            onClick={() => void copy()}
          >
            Copy
          </Button>
        </div>
        <p className='mt-2.5 text-12-5 text-muted-foreground'>
          Each reveal is read from your identity server and recorded in the audit log.
        </p>
      </Card>
      <Callout tone='wa' icon='tri'>
        Rotating the secret is not available yet. If it leaks, delete the application and create a
        new one.
      </Callout>
    </div>
  )
}
