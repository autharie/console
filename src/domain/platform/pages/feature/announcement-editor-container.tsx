import { useEffect, useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'

import type { Schemas } from '@/api/api.client'
import { announcementActions, usePlatformAnnouncement } from '@/api/announcement.api'
import { usePlatformTenants } from '@/api/platform.api'
import { EmptyState } from '@/components/mockup'
import { confirmDialog, toast } from '@/components/mockup/layer'
import {
  formOf,
  imageProblem,
  previewContent,
  validateAnnouncement,
  type AnnouncementForm,
  type FieldErrors,
} from '@/domain/announcements/form'
import { useHere } from '@/domain/announcements/pages/feature/use-here'
import {
  changesNothing,
  failureNotice,
  planSave,
  savedNotice,
  type ImageChange,
  type SavePlan,
} from '@/domain/announcements/save'
import { appConfig } from '@/lib/config'
import { go, platformPath } from '@/lib/nav'
import {
  publicationHint,
  publicationOptions,
  publishNotice,
  saveLabel,
  unpublishNotice,
} from '../../adapters/announcement'
import { messageOf } from '../../notify'
import { AnnouncementEditorPage } from '../ui/announcement-editor-page'
import { gate } from './gate'

type Announcement = Schemas.PlatformAnnouncementView

type PickedImage = { kind: 'keep' } | { kind: 'set'; file: File; url: string } | { kind: 'remove' }

const backToList = () => go(platformPath('announcements'))

const pickedUrl = (image: PickedImage) => {
  if (image.kind === 'keep') return undefined
  return image.kind === 'set' ? image.url : null
}

const changeOf = (image: PickedImage): ImageChange =>
  image.kind === 'set' ? { kind: 'set', file: image.file } : image

function Editor({ loaded }: { loaded: Announcement | null }) {
  const [original, setOriginal] = useState(loaded)
  const [form, setForm] = useState(() => formOf(loaded))
  const [image, setImage] = useState<PickedImage>({ kind: 'keep' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)
  const tenants = usePlatformTenants()
  const { here } = useHere()

  const localImage = useRef<string | null>(null)
  const replaceImage = (next: PickedImage) => {
    if (localImage.current) URL.revokeObjectURL(localImage.current)
    localImage.current = next.kind === 'set' ? next.url : null
    setImage(next)
  }
  useEffect(
    () => () => {
      if (localImage.current) URL.revokeObjectURL(localImage.current)
    },
    []
  )

  const preview = previewContent(form, {
    original,
    pickedImage: pickedUrl(image),
    here,
    apiUrl: appConfig().apiUrl,
    now: new Date(),
  })

  const pickImage = (file: File) => {
    const problem = imageProblem(file)
    setErrors((current) => {
      const next = { ...current }
      if (problem) next.image = problem
      else delete next.image
      return next
    })
    if (!problem) replaceImage({ kind: 'set', file, url: URL.createObjectURL(file) })
  }

  const run = async (plan: SavePlan) => {
    setSaving(true)
    const outcome = await announcementActions.save(plan)
    if (outcome.saved) setOriginal(outcome.saved)
    if (!outcome.failed) {
      toast(savedNotice(plan))
      backToList()
      return
    }
    if (outcome.failed.step === 'publication') replaceImage({ kind: 'keep' })
    toast(failureNotice(plan, outcome.failed.step, messageOf(outcome.failed.error)))
    setSaving(false)
  }

  const save = () => {
    const result = validateAnnouncement(form, { now: new Date(), original })
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    const plan = planSave(result.value, original, changeOf(image))
    if (changesNothing(plan)) {
      backToList()
      return
    }
    const { title, audience, important } = result.value.content
    if (plan.publication.kind === 'publish' && !plan.publication.at) {
      confirmDialog({
        title: `Publish "${title}" now?`,
        body: publishNotice({ audience, important }),
        confirmLabel: 'Publish',
        onConfirm: () => void run(plan),
      })
    } else if (plan.publication.kind === 'unpublish' && original) {
      confirmDialog({
        title: `Unpublish "${title}"?`,
        body: unpublishNotice(original),
        confirmLabel: 'Unpublish',
        danger: true,
        onConfirm: () => void run(plan),
      })
    } else void run(plan)
  }

  return (
    <AnnouncementEditorPage
      state={original?.state ?? null}
      form={form}
      errors={errors}
      imageUrl={preview.imageUrl}
      preview={preview}
      organisations={tenants.data ?? []}
      organisationsLoading={tenants.isLoading}
      publicationOptions={publicationOptions(original)}
      publicationHint={publicationHint(form.publication, original)}
      saveLabel={saveLabel(form.publication, original)}
      saving={saving}
      onChange={(patch: Partial<AnnouncementForm>) =>
        setForm((current) => ({ ...current, ...patch }))
      }
      onPickImage={pickImage}
      onRemoveImage={() => replaceImage({ kind: 'remove' })}
      onSave={save}
      onBack={backToList}
    />
  )
}

export function AnnouncementEditorContainer() {
  const { announcementId } = useParams({ strict: false }) as { announcementId?: string }
  const query = usePlatformAnnouncement(announcementId ?? '')
  if (!announcementId) return <Editor loaded={null} />
  const state = gate(query)
  if (state) return state
  if (!query.data) return <EmptyState>Announcement not found.</EmptyState>
  return <Editor key={announcementId} loaded={query.data} />
}
