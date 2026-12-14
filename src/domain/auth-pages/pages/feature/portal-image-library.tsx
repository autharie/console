import { useState } from 'react'

import {
  useDeletePortalImage,
  usePortalImages,
  useUploadPortalImage,
} from '@/api/portal-images.api'
import { confirmDialog, toast } from '@/components/mockup/layer'
import { messageOf } from '@/domain/branding/pages/feature/message'

import {
  DELETE_IMAGE_BODY,
  LIBRARY_FULL_REASON,
  libraryIsFull,
  type PortalImage,
} from '../../adapters/portal-image'
import { uploadPortalImage } from '../../model/portal-upload'
import { PortalImagePicker } from '../ui/portal-image-picker'

type PortalImageLibraryProps = {
  source: string | undefined
  onUse: (url: string) => void
}

export function PortalImageLibrary({ source, onUse }: PortalImageLibraryProps) {
  const list = usePortalImages()
  const upload = useUploadPortalImage()
  const remove = useDeletePortalImage()
  const [problem, setProblem] = useState<string | null>(null)
  const images = list.data

  const send = (file: File) => {
    setProblem(null)
    uploadPortalImage(file, {
      count: images?.length ?? 0,
      send: upload.mutateAsync,
      setSource: onUse,
    }).then(
      (refused) => {
        if (refused) setProblem(refused)
        else toast('Image uploaded')
      },
      (error: unknown) => toast(messageOf(error))
    )
  }

  const ask = (image: PortalImage) =>
    confirmDialog({
      title: 'Delete this image?',
      body: DELETE_IMAGE_BODY,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () =>
        remove.mutate(image.id, {
          onSuccess: () => toast('Image deleted'),
          onError: (error) => toast(messageOf(error)),
        }),
    })

  return (
    <PortalImagePicker
      images={images}
      loading={list.isLoading}
      failed={list.error !== null}
      source={source}
      uploading={upload.isPending}
      uploadBlockedReason={images && libraryIsFull(images.length) ? LIBRARY_FULL_REASON : null}
      problem={problem}
      onUpload={send}
      onUse={onUse}
      onDelete={ask}
      onRetry={() => void list.refetch()}
    />
  )
}
