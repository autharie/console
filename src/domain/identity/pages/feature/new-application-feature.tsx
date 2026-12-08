import { useState } from 'react'

import { useIssuer } from '@/api/deployment.api'
import { useCreateApplication } from '@/api/identity.api'
import { toast } from '@/components/mockup/layer'
import { applicationPath, applicationsPath, go, realmPath } from '@/lib/nav'

import {
  clientIdError,
  editClientId,
  followName,
  isClientIdRejection,
  kindTitle,
  needsAccess,
  type ClientIdState,
  type FlowStep,
} from '../../adapters/application-flow'
import { nameError, type ApplicationKind } from '../../adapters/application-form'
import type { ApplicationCreated } from '../../adapters/iam-result'
import { messageOf } from '../../lib/errors'
import { ApplicationResult } from '../ui/new-application-result'
import {
  AccessStep,
  ApplicationStep,
  NewApplicationHeader,
  Stepper,
} from '../ui/new-application-steps'
import { useRealmIds } from './hooks'

type Created = ApplicationCreated & {
  name: string
  kind: ApplicationKind
  redirectCount: number
  redirectUri?: string
}

export function NewApplicationFeature() {
  const { orgId, deploymentId, realmId } = useRealmIds()
  const create = useCreateApplication()
  const issuer = useIssuer(deploymentId, realmId)
  const [step, setStep] = useState<FlowStep>('application')
  const [name, setName] = useState('')
  const [client, setClient] = useState<ClientIdState>({ value: '', manual: false })
  const [clientError, setClientError] = useState<string | undefined>()
  const [kind, setKind] = useState<ApplicationKind>('spa')
  const [error, setError] = useState<string | undefined>()
  const [redirects, setRedirects] = useState<string[]>([])
  const [origins, setOrigins] = useState<string[]>([])
  const [created, setCreated] = useState<Created | null>(null)

  const list = () => go(applicationsPath(orgId, deploymentId, realmId))

  const reset = () => {
    setStep('application')
    setName('')
    setClient({ value: '', manual: false })
    setClientError(undefined)
    setKind('spa')
    setError(undefined)
    setRedirects([])
    setOrigins([])
    setCreated(null)
  }

  const submit = async (skip: boolean) => {
    const sentRedirects = skip || !needsAccess(kind) ? [] : redirects
    const sentOrigins = skip || !needsAccess(kind) ? [] : origins
    try {
      const result = await create.mutateAsync({
        name,
        clientId: client.value,
        kind,
        redirectUris: sentRedirects,
        webOrigins: sentOrigins,
      })
      setCreated({
        ...result,
        name: name.trim(),
        kind,
        redirectCount: sentRedirects.length,
        redirectUri: sentRedirects[0],
      })
      setStep('done')
    } catch (failure) {
      const message = messageOf(failure)
      if (isClientIdRejection(message)) {
        setClientError(message)
        setStep('application')
        document.getElementById('application-client-id')?.focus()
      } else toast(message)
    }
  }

  const next = () => {
    const problem = nameError(name)
    const clientProblem = clientIdError(client.value)
    setError(problem ?? undefined)
    setClientError(clientProblem ?? undefined)
    if (problem || clientProblem) {
      document.getElementById(problem ? 'application-name' : 'application-client-id')?.focus()
      return
    }
    if (needsAccess(kind)) setStep('access')
    else void submit(true)
  }

  if (step === 'done' && created) {
    const openApplication = () => go(applicationPath(orgId, deploymentId, realmId, created.id))
    const openAccess = () => go(applicationPath(orgId, deploymentId, realmId, created.id, 'access'))
    const openUsers = () => go(realmPath(orgId, deploymentId, realmId, 'users'))
    return (
      <ApplicationResult
        name={created.name}
        kind={created.kind}
        redirectUri={created.redirectUri}
        typeLabel={kindTitle(created.kind)}
        clientId={created.clientId}
        clientSecret={created.clientSecret}
        issuer={issuer}
        noRedirect={needsAccess(created.kind) && created.redirectCount === 0}
        onCopied={() => toast('Copied')}
        onAddRedirect={openAccess}
        onAnother={reset}
        onOpen={openApplication}
        onAddUsers={openUsers}
      />
    )
  }

  return (
    <div className='mx-auto max-w-[940px] pt-3'>
      <NewApplicationHeader step={step} onBack={list} />
      <Stepper kind={kind} step={step} />
      {step === 'access' ? (
        <AccessStep
          name={name}
          clientId={client.value}
          kind={kind}
          redirects={redirects}
          origins={origins}
          busy={create.isPending}
          onRedirects={setRedirects}
          onOrigins={setOrigins}
          onBack={() => setStep('application')}
          onCreate={(skip) => void submit(skip)}
        />
      ) : (
        <ApplicationStep
          name={name}
          nameError={error}
          clientId={client.value}
          clientIdError={clientError}
          kind={kind}
          busy={create.isPending}
          onName={(value) => {
            setName(value)
            setClient((state) => followName(state, value))
            if (error) setError(undefined)
            if (clientError && !client.manual) setClientError(undefined)
          }}
          onClientId={(value) => {
            setClient(editClientId(value))
            if (clientError) setClientError(undefined)
          }}
          onKind={(value) => {
            setKind(value)
            setRedirects([])
          }}
          onCancel={list}
          onNext={next}
        />
      )}
    </div>
  )
}
