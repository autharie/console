import { useAddOrganisation } from '@/api/shared.api'
import { toast } from '@/components/mockup/layer'
import { go, orgPath } from '@/lib/nav'

import { toastError } from './toast-error'

export function useCreateOrganisation() {
  const add = useAddOrganisation()
  const create = (name: string, after: () => void, onCreated?: () => void) => {
    if (add.isPending) return
    add.mutate(
      { name },
      {
        onSuccess: (created) => {
          onCreated?.()
          after()
          go(orgPath(created.id, 'overview'))
          toast(`${name} created`)
        },
        onError: toastError,
      }
    )
  }
  return { create, pending: add.isPending }
}
