import { Callout } from '@/components/mockup'
import { hostedNotice, type HostedOrganisation } from '../../adapters/access'
import { OrganisationPicker, type PickerOrganisation } from './organisation-picker'

type Props = {
  organisations: ReadonlyArray<PickerOrganisation>
  loading: boolean
  selected: string[]
  hosted: ReadonlyArray<HostedOrganisation>
  error: string | undefined
  onChange: (selected: string[]) => void
}

export function OrganisationsFields({
  organisations,
  loading,
  selected,
  hosted,
  error,
  onChange,
}: Props) {
  return (
    <div className='grid gap-4'>
      <OrganisationPicker
        organisations={organisations}
        loading={loading}
        selected={selected}
        error={undefined}
        onChange={onChange}
      />
      {hosted.length > 0 ? (
        <Callout tone='wa' icon='alert'>
          <ul className='m-0 list-none p-0'>
            {hosted.map((organisation) => (
              <li key={organisation.id}>{hostedNotice(organisation)}</li>
            ))}
          </ul>
        </Callout>
      ) : null}
      {error ? (
        <Callout tone='er' icon='alert'>
          {error}
        </Callout>
      ) : null}
    </div>
  )
}
