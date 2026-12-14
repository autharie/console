import { useRef } from 'react'

import { Field } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PORTAL_IMAGE_ACCEPT } from '@/domain/shared/logic/image-file'
import { cn } from '@/lib/utils'

import { imageInUse, type PortalImage } from '../../adapters/portal-image'

const SKELETONS = ['a', 'b', 'c', 'd', 'e', 'f']

type PortalImagePickerProps = {
  images: PortalImage[] | undefined
  loading: boolean
  failed: boolean
  source: string | undefined
  uploading: boolean
  uploadBlockedReason: string | null
  problem: string | null
  onUpload: (file: File) => void
  onUse: (url: string) => void
  onDelete: (image: PortalImage) => void
  onRetry: () => void
}

const checker =
  'bg-[conic-gradient(var(--color-muted)_25%,var(--color-background)_0_50%,var(--color-muted)_0_75%,var(--color-background)_0)] bg-[length:10px_10px]'

export function PortalImagePicker(p: PortalImagePickerProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Field
        label='Upload'
        hint={p.uploadBlockedReason ?? 'PNG, JPEG, WebP or SVG, 2 MB at most.'}
        error={p.problem}
      >
        <div>
          <Button
            size='sm'
            disabled={p.uploading || p.uploadBlockedReason !== null}
            onClick={() => input.current?.click()}
          >
            {p.uploading ? 'Uploading…' : 'Upload image'}
          </Button>
          <input
            ref={input}
            type='file'
            accept={PORTAL_IMAGE_ACCEPT}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) p.onUpload(file)
            }}
          />
        </div>
      </Field>
      <Field label='Library'>
        {p.loading ? (
          <div className='flex flex-wrap gap-2'>
            {SKELETONS.map((key) => (
              <Skeleton key={key} className='size-12' />
            ))}
          </div>
        ) : p.failed || !p.images ? (
          <p className='flex items-center gap-2 text-12-5 text-er'>
            The library did not load.
            <Button size='sm' variant='ghost' onClick={p.onRetry}>
              Retry
            </Button>
          </p>
        ) : p.images.length === 0 ? (
          <p className='text-12-5 text-subtle'>
            No image yet. Upload one to use it on any page of this deployment.
          </p>
        ) : (
          <ul className='m-0 flex list-none flex-wrap gap-2 p-0'>
            {p.images.map((image) => {
              const used = imageInUse(image, p.source)
              return (
                <li key={image.id} className='group relative'>
                  <button
                    type='button'
                    aria-label={used ? 'Image in use' : 'Use this image'}
                    aria-pressed={used}
                    onClick={() => p.onUse(image.url)}
                    className={cn(
                      'focus-ring block size-12 cursor-pointer overflow-hidden rounded-md border p-0',
                      checker,
                      used ? 'border-brand ring-2 ring-brand' : 'border-border'
                    )}
                  >
                    <img src={image.url} alt='' className='size-full object-contain' />
                  </button>
                  {used ? (
                    <span className='pointer-events-none absolute bottom-0 left-0 rounded-tr-sm rounded-bl-md bg-brand px-1 text-[10px]/4 font-medium text-background'>
                      In use
                    </span>
                  ) : null}
                  <button
                    type='button'
                    aria-label='Delete this image'
                    onClick={() => p.onDelete(image)}
                    className='focus-ring absolute -top-1.5 -right-1.5 hidden size-5 cursor-pointer place-items-center rounded-full border border-border bg-background p-0 text-12-5 leading-none text-er group-focus-within:grid group-hover:grid'
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Field>
    </>
  )
}
