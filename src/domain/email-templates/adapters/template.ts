import type { Schemas } from '@/api/api.client'

export type EmailType = 'reset_password' | 'magic_link' | 'email_verification'
export type ExportFormat = 'json' | 'mjml'

export const EMAIL_TYPES: ReadonlyArray<EmailType> = [
  'reset_password',
  'magic_link',
  'email_verification',
]

const LABELS: Record<EmailType, string> = {
  reset_password: 'Reset password',
  magic_link: 'Magic link',
  email_verification: 'Email verification',
}

export const EMAIL_TYPE_OPTIONS: ReadonlyArray<readonly [EmailType, string]> = EMAIL_TYPES.map(
  (type) => [type, LABELS[type]] as const
)

export const DEFAULT_EMAIL_TYPE: EmailType = 'reset_password'

export const MAX_TEMPLATE_NAME = 100
export const MAX_MJML_BYTES = 256 * 1024

export const emailTypeLabel = (type: EmailType): string => LABELS[type]

export const isEmailType = (value: unknown): value is EmailType =>
  typeof value === 'string' && EMAIL_TYPES.some((type) => type === value)

export type TemplateSummary = {
  id: string
  name: string
  emailType: EmailType
  createdAt: string
  updatedAt: string
}

export type TemplateDetail = TemplateSummary & { mjml: string; structure: unknown }

export type TemplatePage = { items: TemplateSummary[]; nextPage: number | null }

export type TemplateExport = { format: ExportFormat; content: string }

export type TemplateDraft = { name: string; emailType: EmailType; mjml: string }

export type NewTemplate = Omit<TemplateDraft, 'mjml'> &
  (
    | { mjml: string; structure?: undefined }
    | { structure: Record<string, unknown>; mjml?: undefined }
  )

export type TemplateDraftErrors = { name?: string; mjml?: string }

export const emptyTemplateDraft = (): TemplateDraft => ({
  name: '',
  emailType: DEFAULT_EMAIL_TYPE,
  mjml: '',
})

function hasControl(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

export function nameError(value: string): string | undefined {
  const name = value.trim()
  if (name === '') return 'Give the template a name.'
  if (name.length > MAX_TEMPLATE_NAME) return `Use at most ${MAX_TEMPLATE_NAME} characters.`
  if (hasControl(name)) return 'Remove the control characters.'
  return undefined
}

export const byteLength = (value: string): number => new TextEncoder().encode(value).length

export function mjmlError(value: string): string | undefined {
  if (value.trim() === '') return 'Paste the MJML source.'
  if (byteLength(value) > MAX_MJML_BYTES) return 'The MJML source is larger than 256 KiB.'
  return undefined
}

export function templateDraftErrors(draft: TemplateDraft): TemplateDraftErrors {
  const errors: TemplateDraftErrors = {}
  const name = nameError(draft.name)
  if (name) errors.name = name
  const mjml = mjmlError(draft.mjml)
  if (mjml) errors.mjml = mjml
  return errors
}

export const hasTemplateErrors = (errors: TemplateDraftErrors): boolean =>
  Object.keys(errors).length > 0

export const listOperation = (
  page: number,
  limit: number,
  emailType: EmailType | undefined
): Schemas.IamOperationBody => ({
  type: 'email_templates.list',
  page,
  limit,
  ...(emailType ? { email_type: emailType } : {}),
})

export const createOperation = (draft: NewTemplate): Schemas.IamOperationBody =>
  draft.structure
    ? {
        type: 'email_templates.create',
        name: draft.name.trim(),
        email_type: draft.emailType,
        structure: draft.structure,
      }
    : {
        type: 'email_templates.create',
        name: draft.name.trim(),
        email_type: draft.emailType,
        mjml: draft.mjml,
      }

export const updateOperation = (
  id: string,
  structure: Record<string, unknown>,
  name: string | undefined
): Schemas.IamOperationBody => {
  const trimmed = name?.trim()
  return {
    type: 'email_templates.update',
    id,
    structure,
    ...(trimmed ? { name: trimmed } : {}),
  }
}

export const renameOperation = (id: string, name: string): Schemas.IamOperationBody => ({
  type: 'email_templates.rename',
  id,
  name: name.trim(),
})

export const exportOperation = (id: string, format: ExportFormat): Schemas.IamOperationBody => ({
  type: 'email_templates.export',
  id,
  format,
})

const FALLBACK_FILE = 'email-template'
const MAX_FILE_STEM = 60

export function exportFileName(name: string, format: ExportFormat): string {
  const stem = name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, MAX_FILE_STEM)
    .replace(/-+$/, '')
  return `${stem || FALLBACK_FILE}.${format}`
}

export const exportMime = (format: ExportFormat): string =>
  format === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8'

export const sameName = (a: string, b: string): boolean => a.trim() === b.trim()
