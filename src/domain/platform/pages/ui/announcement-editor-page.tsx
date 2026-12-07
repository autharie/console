import { useRef, type ReactNode } from 'react'

import type { Schemas } from '@/api/api.client'
import { Field, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { CATEGORIES, CATEGORY_LABEL, type CardContent } from '@/domain/announcements/card'
import { CONSOLE_PAGES } from '@/domain/announcements/console-page'
import {
  IMAGE_ACCEPT,
  type ActionKind,
  type AnnouncementForm,
  type FieldErrors,
  type PublicationMode,
} from '@/domain/announcements/form'
import { AnnouncementCard } from '@/domain/announcements/pages/ui/announcement-card'
import { ANNOUNCEMENT_STATE } from '../../adapters/announcement'
import {
  AnnouncementAudiencePicker,
  type AudienceOrganisation,
} from './announcement-audience-picker'
import { AnnouncementPointsEditor } from './announcement-points-editor'
import { BackLink, DetailHeader, DetailTitle } from './cells'

type Props = {
  state: Schemas.AnnouncementState | null
  form: AnnouncementForm
  errors: FieldErrors
  imageUrl: string | null
  preview: CardContent
  organisations: ReadonlyArray<AudienceOrganisation>
  organisationsLoading: boolean
  publicationOptions: ReadonlyArray<{ value: PublicationMode; label: string }>
  publicationHint: string
  saveLabel: string
  saving: boolean
  onChange: (patch: Partial<AnnouncementForm>) => void
  onPickImage: (file: File) => void
  onRemoveImage: () => void
  onSave: () => void
  onBack: () => void
}

const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABEL[value] }))

const ACTION_OPTIONS: ReadonlyArray<{ value: ActionKind; label: string }> = [
  { value: 'none', label: 'No button' },
  { value: 'url', label: 'External link' },
  { value: 'page', label: 'Console page' },
]

const AUDIENCE_OPTIONS: ReadonlyArray<{
  value: AnnouncementForm['audienceKind']
  label: string
}> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'organisations', label: 'Chosen organisations' },
]

const PAGE_SPACES = [...new Set(CONSOLE_PAGES.map((page) => page.space))]

function Section(p: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className='rounded-lg border border-border bg-background'>
      <header className='border-b border-border px-4 py-3'>
        <h2 className='m-0 text-sm font-medium'>{p.title}</h2>
        {p.description ? (
          <p className='m-0 mt-0.5 text-12-5 leading-5 text-subtle'>{p.description}</p>
        ) : null}
      </header>
      <div className='grid gap-4 p-4 [&>div]:mb-0'>{p.children}</div>
    </section>
  )
}

function ImageField(p: Pick<Props, 'imageUrl' | 'errors' | 'onPickImage' | 'onRemoveImage'>) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <Field
      label='Header image'
      hint='PNG, JPEG or WebP, 2 MB at most. Without one, the card shows the colour of its category.'
      error={p.errors.image}
    >
      <div className='flex flex-wrap items-center gap-2'>
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt=''
            className='h-14 w-32 rounded-md border border-border bg-muted object-cover'
          />
        ) : (
          <span className='grid h-14 w-32 place-items-center rounded-md border border-dashed border-border text-12-5 text-subtle'>
            No image
          </span>
        )}
        <Button size='sm' onClick={() => input.current?.click()}>
          {p.imageUrl ? 'Replace' : 'Choose image'}
        </Button>
        {p.imageUrl ? (
          <Button size='sm' variant='ghost' onClick={p.onRemoveImage}>
            Remove
          </Button>
        ) : null}
        <input
          ref={input}
          type='file'
          accept={IMAGE_ACCEPT}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) p.onPickImage(file)
          }}
        />
      </div>
    </Field>
  )
}

function ButtonSection({ form, errors, onChange }: Pick<Props, 'form' | 'errors' | 'onChange'>) {
  return (
    <Section title='Button' description='One button under the points. Optional.'>
      <div>
        <Segmented
          aria-label='Button'
          value={form.actionKind}
          onValueChange={(actionKind) => onChange({ actionKind })}
          options={ACTION_OPTIONS}
        />
      </div>
      {form.actionKind === 'none' ? null : (
        <Field label='Label' error={errors.actionLabel}>
          <Input
            aria-label='Button label'
            placeholder='Learn more'
            value={form.actionLabel}
            aria-invalid={errors.actionLabel ? true : undefined}
            onChange={(e) => onChange({ actionLabel: e.target.value })}
          />
        </Field>
      )}
      {form.actionKind === 'url' ? (
        <Field label='Address' hint='Opens in a new tab.' error={errors.actionUrl}>
          <Input
            aria-label='Button address'
            placeholder='https://'
            value={form.actionUrl}
            aria-invalid={errors.actionUrl ? true : undefined}
            onChange={(e) => onChange({ actionUrl: e.target.value })}
          />
        </Field>
      ) : null}
      {form.actionKind === 'page' ? (
        <Field
          label='Page'
          hint='Opens in the organisation each reader is in. A page of a deployment they are not in leads to their deployments list.'
          error={errors.actionPage}
        >
          <Select value={form.actionPage} onValueChange={(actionPage) => onChange({ actionPage })}>
            <SelectTrigger
              aria-label='Button page'
              aria-invalid={errors.actionPage ? true : undefined}
            >
              <SelectValue placeholder='Pick a page' />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SPACES.map((space) => (
                <SelectGroup key={space}>
                  <SelectLabel>{space}</SelectLabel>
                  {CONSOLE_PAGES.filter((page) => page.space === space).map((page) => (
                    <SelectItem key={page.slug} value={page.slug}>
                      {page.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}
    </Section>
  )
}

function DateInput(p: {
  label: string
  value: string
  invalid: boolean
  onChange: (value: string) => void
  onClear?: () => void
}) {
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Input
        type='datetime-local'
        aria-label={p.label}
        className='w-56'
        value={p.value}
        aria-invalid={p.invalid ? true : undefined}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.onClear && p.value ? (
        <Button size='sm' variant='ghost' onClick={p.onClear}>
          Clear
        </Button>
      ) : null}
    </div>
  )
}

export function AnnouncementEditorPage(p: Props) {
  const { form, errors, onChange } = p
  return (
    <>
      <DetailHeader
        title={
          <DetailTitle
            back={<BackLink label='← Announcements' onClick={p.onBack} />}
            title={
              <>
                {p.state ? 'Edit announcement' : 'New announcement'}
                {p.state ? (
                  <Tag tone={ANNOUNCEMENT_STATE[p.state].tone}>
                    {ANNOUNCEMENT_STATE[p.state].label}
                  </Tag>
                ) : null}
              </>
            }
            sub="The preview is the card users get in What's new."
          />
        }
        actions={
          <>
            <Button variant='ghost' onClick={p.onBack}>
              Cancel
            </Button>
            <Button variant='pri' disabled={p.saving} onClick={p.onSave}>
              {p.saveLabel}
            </Button>
          </>
        }
      />
      <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]'>
        <div className='grid gap-4'>
          <Section title='Announcement'>
            <Field label='Title' error={errors.title}>
              <Input
                aria-label='Title'
                value={form.title}
                aria-invalid={errors.title ? true : undefined}
                onChange={(e) => onChange({ title: e.target.value })}
              />
            </Field>
            <Field label='Category'>
              <div>
                <Segmented
                  aria-label='Category'
                  value={form.category}
                  onValueChange={(category) => onChange({ category })}
                  options={CATEGORY_OPTIONS}
                />
              </div>
            </Field>
            <ImageField
              imageUrl={p.imageUrl}
              errors={errors}
              onPickImage={p.onPickImage}
              onRemoveImage={p.onRemoveImage}
            />
          </Section>

          <Section title='Points' description='What changed, one line each. Plain text.'>
            <AnnouncementPointsEditor
              points={form.points}
              errors={errors}
              onChange={(points) => onChange({ points })}
            />
          </Section>

          <ButtonSection form={form} errors={errors} onChange={onChange} />

          <Section title='Audience' description='Who receives it.'>
            <div>
              <Segmented
                aria-label='Audience'
                value={form.audienceKind}
                onValueChange={(audienceKind) => onChange({ audienceKind })}
                options={AUDIENCE_OPTIONS}
              />
            </div>
            {form.audienceKind === 'organisations' ? (
              <AnnouncementAudiencePicker
                organisations={p.organisations}
                loading={p.organisationsLoading}
                selected={form.organisationIds}
                error={errors.organisations}
                onChange={(organisationIds) => onChange({ organisationIds })}
              />
            ) : null}
          </Section>

          <Section title='Options'>
            <label className='flex cursor-pointer items-start gap-3'>
              <Switch
                aria-label='Important'
                className='mt-0.5'
                checked={form.important}
                onCheckedChange={(important) => onChange({ important })}
              />
              <span className='grid gap-0.5'>
                <span className='text-13 font-medium'>Important</span>
                <span className='text-12-5 leading-5 text-subtle'>
                  Opens in a dialog the next time each user loads the console, once.
                </span>
              </span>
            </label>
            <Field
              label='End date'
              hint="Optional, in your local time. After it, the announcement leaves What's new."
              error={errors.expiresAt}
            >
              <DateInput
                label='End date'
                value={form.expiresAt}
                invalid={Boolean(errors.expiresAt)}
                onChange={(expiresAt) => onChange({ expiresAt })}
                onClear={() => onChange({ expiresAt: '' })}
              />
            </Field>
          </Section>

          <Section title='Publication'>
            <div>
              <Segmented
                aria-label='Publication'
                value={form.publication}
                onValueChange={(publication) => onChange({ publication })}
                options={p.publicationOptions}
              />
            </div>
            {form.publication === 'schedule' ? (
              <Field label='Publication date' hint={p.publicationHint} error={errors.publishAt}>
                <DateInput
                  label='Publication date'
                  value={form.publishAt}
                  invalid={Boolean(errors.publishAt)}
                  onChange={(publishAt) => onChange({ publishAt })}
                />
              </Field>
            ) : (
              <p className='m-0 text-12-5 leading-5 text-subtle'>{p.publicationHint}</p>
            )}
          </Section>
        </div>

        <aside aria-label='Preview' className='grid gap-2 lg:sticky lg:top-4'>
          <span className='text-13 font-medium'>Preview</span>
          <AnnouncementCard content={p.preview} onAction={(_, event) => event.preventDefault()} />
        </aside>
      </div>
    </>
  )
}
