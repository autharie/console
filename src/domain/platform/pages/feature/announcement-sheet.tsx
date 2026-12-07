import { useState } from 'react'

import type { Schemas } from '@/api/api.client'
import { announcementActions, usePlatformAnnouncements } from '@/api/announcement.api'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  EMPTY_ANNOUNCEMENT_FORM,
  changedFields,
  toForm,
  validateAnnouncement,
  type AnnouncementErrors,
} from '@/domain/announcements/form'
import { attempt } from '../../notify'
import { SheetScope } from './sheet-scope'

function AnnouncementEditor({ existing }: { existing?: Schemas.AnnouncementView }) {
  const [form, setForm] = useState(() => (existing ? toForm(existing) : EMPTY_ANNOUNCEMENT_FORM))
  const [errors, setErrors] = useState<AnnouncementErrors>({})
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }))

  const submit = async () => {
    const result = validateAnnouncement(form)
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    if (existing) {
      const changes = changedFields(existing, result.value)
      if (Object.keys(changes).length === 0) {
        closeLayer()
        return
      }
      setSaving(true)
      const saved = await attempt(async () => {
        await announcementActions.update(existing.id, changes)
        closeLayer()
        toast('Announcement saved')
      })
      if (!saved) setSaving(false)
      return
    }
    setSaving(true)
    const saved = await attempt(async () => {
      await announcementActions.create(result.value)
      closeLayer()
      toast('Draft created')
    })
    if (!saved) setSaving(false)
  }

  return (
    <SheetScope>
      <SheetFrame
        title={existing ? 'Edit announcement' : 'New announcement'}
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' disabled={saving} onClick={submit}>
              Save
            </Button>
          </>
        }
      >
        <Field label='Title' error={errors.title}>
          <Input
            aria-label='Title'
            value={form.title}
            aria-invalid={errors.title ? true : undefined}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
        <Field label='Text' hint='Plain text. Line breaks are kept.' error={errors.body}>
          <Textarea
            aria-label='Text'
            value={form.body}
            aria-invalid={errors.body ? true : undefined}
            onChange={(e) => set({ body: e.target.value })}
          />
        </Field>
        <Field label='Link' hint='Optional. An https:// address.' error={errors.link}>
          <Input
            aria-label='Link'
            placeholder='https://'
            value={form.link}
            aria-invalid={errors.link ? true : undefined}
            onChange={(e) => set({ link: e.target.value })}
          />
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}

export function AnnouncementSheet({ id }: { id: string }) {
  const list = usePlatformAnnouncements()
  if (!id) return <AnnouncementEditor />
  const existing = list.data?.find((announcement) => announcement.id === id)
  return existing ? <AnnouncementEditor existing={existing} /> : null
}
