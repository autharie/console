import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { PageCloudCredentials } from '@/domain/cloud-providers/pages/ui/page-cloud-credentials'
import { CREDENTIALS } from '@/data/fixtures'

export function CloudAccountsPage() {
  const [credentials, setCredentials] = useState(CREDENTIALS)

  const register = (request: Schemas.RegisterCloudCredentialRequest, onDone: () => void) => {
    setCredentials((all) => [
      ...all,
      {
        id: `cred_${all.length + 1}`,
        label: request.label,
        provider: request.provider,
        created_at: new Date().toISOString(),
        scope_checked_at: new Date().toISOString(),
      },
    ])
    onDone()
  }

  return (
    <PageCloudCredentials
      credentials={credentials}
      isLoading={false}
      isSaving={false}
      onRegister={register}
      onDelete={(credential) =>
        setCredentials((all) => all.filter((entry) => entry.id !== credential.id))
      }
      onDialogClosed={() => undefined}
    />
  )
}
