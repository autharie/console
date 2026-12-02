import {
  useDeleteCredential,
  useGetCredentials,
  useRegisterCredential,
} from '@/api/cloud-provider.api'
import { PageCloudCredentials } from '../ui/page-cloud-credentials'

export default function PageCloudCredentialsFeature() {
  const credentials = useGetCredentials()
  const register = useRegisterCredential()
  const remove = useDeleteCredential()

  return (
    <PageCloudCredentials
      credentials={credentials.data ?? []}
      isLoading={credentials.isLoading}
      isSaving={register.isPending || remove.isPending}
      onRegister={(request, onDone) => register.mutate(request, { onSuccess: onDone })}
      onDelete={(credential) => remove.mutate(credential.id)}
      onDialogClosed={() => undefined}
    />
  )
}
