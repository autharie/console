import { TEMPLATES } from '@/domain/email-templates/data/templates'
import type { EmailTemplate } from '@/domain/email-templates/types'

import { respond } from './respond'

const db = { templates: structuredClone(TEMPLATES) }

export type SaveTemplateInput = { id: string; subject: string; doc: string }

export const listEmailTemplates = () => respond(db.templates)

export async function saveEmailTemplate(input: SaveTemplateInput): Promise<EmailTemplate> {
  const template = db.templates.find((entry) => entry.id === input.id)
  if (!template) throw new Error('Template not found')
  template.subject = input.subject
  template.edited = 'Today'
  template.doc = input.doc
  return respond(template)
}
