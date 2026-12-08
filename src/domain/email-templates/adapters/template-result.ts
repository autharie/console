import {
  MALFORMED,
  nextPageOf,
  record,
  stringList,
  text,
  type Record_,
} from '@/domain/identity/adapters/iam-result'

import {
  isEmailType,
  type EmailType,
  type TemplateDetail,
  type TemplateExport,
  type TemplatePage,
  type TemplateSummary,
} from './template'

function emailType(source: Record_, key: string): EmailType {
  const value = source[key]
  if (!isEmailType(value)) throw new Error(MALFORMED)
  return value
}

function summary(source: Record_): TemplateSummary {
  return {
    id: text(source, 'id'),
    name: text(source, 'name'),
    emailType: emailType(source, 'email_type'),
    createdAt: text(source, 'created_at'),
    updatedAt: text(source, 'updated_at'),
  }
}

export function parseTemplatePage(value: unknown): TemplatePage {
  const source = record(value)
  const items = source.items
  if (!Array.isArray(items)) throw new Error(MALFORMED)
  return { items: items.map((item) => summary(record(item))), nextPage: nextPageOf(source) }
}

export function parseTemplateDetail(value: unknown): TemplateDetail {
  const source = record(value)
  return { ...summary(source), mjml: text(source, 'mjml'), structure: source.structure ?? null }
}

export function parseVariables(value: unknown): string[] {
  return stringList(record(value), 'variables')
}

export function parseExport(value: unknown): TemplateExport {
  const source = record(value)
  const format = source.format
  if (format !== 'json' && format !== 'mjml') throw new Error(MALFORMED)
  return { format, content: text(source, 'content') }
}

export function parseTemplateRef(value: unknown): { id: string } {
  return { id: text(record(value), 'id') }
}
