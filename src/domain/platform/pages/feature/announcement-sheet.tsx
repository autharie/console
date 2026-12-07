import { useState } from 'react'

import { announcementActions } from '@/api/announcement.api'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  EMPTY_ANNOUNCEMENT_FORM,
  validateAnnouncement,
  type AnnouncementErrors,
} from '@/domain/announcements/form'
import { attempt } from '../../notify'
import { SheetScope } from './sheet-scope'

export function AnnouncementSheet() {
  const [form, setForm] = useState(EMPTY_ANNOUNCEMENT_FORM)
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
        title='New announcement'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' disabled={saving} onClick={submit}>
              Save draft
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
        <Field label='Point' hint='What changed, in a few words.' error={errors.pointTitle}>
          <Input
            aria-label='Point'
            value={form.pointTitle}
            aria-invalid={errors.pointTitle ? true : undefined}
            onChange={(e) => set({ pointTitle: e.target.value })}
          />
        </Field>
        <Field
          label='Text'
          hint='Plain text, 240 characters at most. Line breaks are kept.'
          error={errors.pointText}
        >
          <Textarea
            aria-label='Text'
            value={form.pointText}
            aria-invalid={errors.pointText ? true : undefined}
            onChange={(e) => set({ pointText: e.target.value })}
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
