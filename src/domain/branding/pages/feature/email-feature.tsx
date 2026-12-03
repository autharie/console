import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'

import { toast } from '@/components/mockup/layer'

import { DEFAULT_EMAIL_PROVIDER } from '../../data/providers'
import { parseEmailSearch } from '../../search'
import { useSearchNav } from './use-search-nav'
import { EmailPage, type EmailValues } from '../ui/email-page'

const INITIAL: EmailValues = {
  host: 'smtp.acme-sante.fr',
  port: '587',
  username: 'autharie@acme-sante.fr',
  password: '••••••••••',
  token: '',
  accessKey: '',
  region: 'eu-west-3',
  from: 'Acme Santé <no-reply@acme-sante.fr>',
}

export function EmailFeature() {
  const search = parseEmailSearch(useSearch({ strict: false }))
  const setSearch = useSearchNav()
  const [values, setValues] = useState(INITIAL)

  return (
    <EmailPage
      provider={search.provider ?? DEFAULT_EMAIL_PROVIDER}
      values={values}
      onProvider={(provider) =>
        setSearch({ provider: provider === DEFAULT_EMAIL_PROVIDER ? undefined : provider }, true)
      }
      onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))}
      onTest={() => toast('Test sent to nathael@acme-sante.fr')}
      onSave={() => toast('Saved')}
    />
  )
}
