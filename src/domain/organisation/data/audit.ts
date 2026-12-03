export const AUDIT_DAYS = ['7', '30', '90'] as const

export type AuditDays = (typeof AUDIT_DAYS)[number]
