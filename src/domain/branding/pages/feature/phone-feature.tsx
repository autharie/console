import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'

import { toast } from '@/components/mockup/layer'

import { DEFAULT_PHONE_PROVIDER } from '../../data/providers'
import { parsePhoneSearch } from '../../search'
import { useSearchNav } from './use-search-nav'
import { PhonePage, type PhoneValues } from '../ui/phone-page'

const INITIAL: PhoneValues = { key: '', secret: '', sender: '' }

export function PhoneFeature() {
  const search = parsePhoneSearch(useSearch({ strict: false }))
  const setSearch = useSearchNav()
  const [values, setValues] = useState(INITIAL)

  return (
    <PhonePage
      provider={search.provider ?? DEFAULT_PHONE_PROVIDER}
      values={values}
      onProvider={(provider) =>
        setSearch({ provider: provider === DEFAULT_PHONE_PROVIDER ? undefined : provider }, true)
      }
      onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))}
      onTest={() => toast('Test SMS sent')}
      onSave={() => toast('Saved')}
    />
  )
}
