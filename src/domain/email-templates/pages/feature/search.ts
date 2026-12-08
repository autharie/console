import { asOneOf, dropUndefined } from '@/lib/search'
import { parsePage, type PageSearch, type Raw } from '@/domain/identity/pages/feature/search'

import { EMAIL_TYPES, type EmailType } from '../../adapters/template'

export type TemplatesSearch = PageSearch & { type?: EmailType }

export const parseTemplates = (raw: Raw): TemplatesSearch =>
  dropUndefined({
    ...parsePage(raw),
    type: asOneOf(raw.type, EMAIL_TYPES),
  })
