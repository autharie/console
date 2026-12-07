import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import {
  formOf,
  pointField,
  previewContent,
  validateAnnouncement,
  type AnnouncementForm,
} from '@/domain/announcements/form'
import { publicationHint, publicationOptions, saveLabel } from '../../adapters/announcement'
import { AnnouncementEditorPage } from './announcement-editor-page'

type Props = ComponentProps<typeof AnnouncementEditorPage>

const NOW = new Date('2026-12-08T12:00:00Z')
const ignore = () => undefined

function render(form: AnnouncementForm, overrides: Partial<Props> = {}) {
  const preview = previewContent(form, {
    original: null,
    pickedImage: undefined,
    here: { orgId: 'org-1', deploymentId: '', realmId: '' },
    apiUrl: 'https://api.autharie.fr',
    now: NOW,
  })
  return renderToStaticMarkup(
    <AnnouncementEditorPage
      state={null}
      form={form}
      errors={{}}
      imageUrl={preview.imageUrl}
      preview={preview}
      organisations={[{ id: 'org-1', name: 'Acme', slug: 'acme' }]}
      organisationsLoading={false}
      publicationOptions={publicationOptions(null)}
      publicationHint={publicationHint(form.publication, null)}
      saveLabel={saveLabel(form.publication, null)}
      saving={false}
      onChange={ignore}
      onPickImage={ignore}
      onRemoveImage={ignore}
      onSave={ignore}
      onBack={ignore}
      {...overrides}
    />
  )
}

const written: AnnouncementForm = {
  ...formOf(null),
  title: 'Agents are here',
  points: [{ key: 'a', icon: 'rocket', title: 'Faster start', text: 'In two seconds.' }],
}

describe('AnnouncementEditorPage', () => {
  it('spec-ann2-23 shows what is typed in the form and in the preview card', () => {
    const html = render(written)
    const preview = html.slice(html.indexOf('aria-label="Preview"'))

    expect(html).toContain('value="Agents are here"')
    expect(preview).toContain('Agents are here')
    expect(preview).toContain('Faster start')
    expect(preview).toContain('In two seconds.')
  })

  it('spec-ann2-24 shows the error of each field a blank form fails on', () => {
    const blank = formOf(null)
    const result = validateAnnouncement(blank, { now: NOW, original: null })
    const errors = 'errors' in result ? result.errors : {}

    const html = render(blank, { errors })

    expect(errors[pointField(0, 'text')]).toBe('Some text is required.')
    expect(html.match(/role="alert"/g)).toHaveLength(3)
    expect(html).toContain('Some text is required.')
    expect(html.match(/aria-invalid="true"/g)).toHaveLength(3)
  })

  it('lists the organisations only for an audience of organisations', () => {
    expect(render(written)).not.toContain('Acme')
    expect(render({ ...written, audienceKind: 'organisations' })).toContain('Acme')
  })

  it('asks for a date only when scheduling, and names the save after the publication', () => {
    const draft = render(written)
    const scheduled = render({ ...written, publication: 'schedule' })

    expect(draft).not.toContain('aria-label="Publication date"')
    expect(draft).toContain('Save draft')
    expect(scheduled).toContain('aria-label="Publication date"')
    expect(scheduled).toContain('Save and schedule')
  })
})
