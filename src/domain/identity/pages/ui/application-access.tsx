import { Callout } from '@/components/mockup'

import { originValidator, redirectValidator } from '../../adapters/application-flow'
import { syncEntries, toggleEntry, type ApplicationDraft } from '../../adapters/application-draft'
import type { ApplicationKind } from '../../adapters/application-form'
import { Card } from './detail-fields'
import { ListInput } from './list-input'

type AccessProps = {
  kind: ApplicationKind
  draft: ApplicationDraft
  onChange: (patch: Partial<ApplicationDraft>) => void
}

export function ApplicationAccess({ kind, draft, onChange }: AccessProps) {
  if (kind === 'm2m') {
    return (
      <Callout tone='in' icon='info'>
        Machine-to-machine applications sign in with their client ID and secret. They have no
        redirect URIs or web origins.
      </Callout>
    )
  }
  const redirect = redirectValidator(kind)
  const placeholder =
    kind === 'native' ? 'com.example.app://oauth' : 'https://app.example.com/callback'
  return (
    <div className='flex flex-col gap-5'>
      <Card label='Redirect URIs'>
        <ListInput
          title='Redirect URIs'
          addLabel='Add a redirect URI'
          placeholder={placeholder}
          description='Where users land after they sign in. Turn one off to keep it without accepting it.'
          entries={draft.redirectUris.map((entry) => entry.value)}
          onChange={(values) => onChange({ redirectUris: syncEntries(draft.redirectUris, values) })}
          validate={redirect}
          toggle={{
            isOn: (value) =>
              draft.redirectUris.find((entry) => entry.value === value)?.enabled ?? true,
            onToggle: (value, on) =>
              onChange({ redirectUris: toggleEntry(draft.redirectUris, value, on) }),
          }}
        />
      </Card>
      <Card label='Post-logout redirect URIs'>
        <ListInput
          title='Post-logout redirect URIs'
          addLabel='Add a post-logout redirect URI'
          placeholder='https://app.example.com/signed-out'
          description='Where users land after they sign out.'
          optional
          entries={draft.postLogoutRedirectUris.map((entry) => entry.value)}
          onChange={(values) =>
            onChange({ postLogoutRedirectUris: syncEntries(draft.postLogoutRedirectUris, values) })
          }
          validate={redirect}
          toggle={{
            isOn: (value) =>
              draft.postLogoutRedirectUris.find((entry) => entry.value === value)?.enabled ?? true,
            onToggle: (value, on) =>
              onChange({
                postLogoutRedirectUris: toggleEntry(draft.postLogoutRedirectUris, value, on),
              }),
          }}
        />
      </Card>
      <Card label='Web origins'>
        <ListInput
          title='Web origins'
          addLabel='Add a web origin'
          placeholder='https://app.example.com'
          description='Websites allowed to call the token endpoint from a browser. A scheme and a host, nothing after.'
          optional
          entries={draft.webOrigins}
          onChange={(webOrigins) => onChange({ webOrigins })}
          validate={originValidator}
        />
      </Card>
    </div>
  )
}
