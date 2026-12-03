import type { Deployment } from '@/domain/shared/types'

export type Article = { title: string; summary: string }

export type Probe = { category: string; subject: string; body: string; deployment?: Deployment }

type Rule = Article & { matches: (probe: Probe) => boolean }

const text = (p: Probe) => `${p.subject} ${p.body}`

const RULES: Rule[] = [
  {
    title: 'A deployment fails with "storage class does not exist"',
    summary:
      'Retry with the "standard" class, or ask support to map your offer on that data plane.',
    matches: (p) => Boolean(p.deployment?.failure && /storage/i.test(p.deployment.failure)),
  },
  {
    title: 'My MAU quota is almost reached',
    summary: 'What happens above the quota, and how to raise it without downtime.',
    matches: (p) =>
      p.category === 'plan' ||
      /quota|limit|mau/i.test(text(p)) ||
      Boolean(p.deployment && p.deployment.mau / p.deployment.maxMau > 0.8),
  },
  {
    title: 'How automatic upgrades and the maintenance window work',
    summary: 'No downtime: pods are replaced one at a time, in your window.',
    matches: (p) => p.category === 'upgrade' || /upgrade|maintenance|version/i.test(text(p)),
  },
  {
    title: 'A webhook endpoint answers 410 or 404',
    summary: 'Fix the URL, then replay the failed deliveries from the sidebar.',
    matches: (p) => p.category === 'webhooks' || /webhook|410|404/i.test(text(p)),
  },
  {
    title: 'Emails are late or not delivered',
    summary: 'The shared relay is rate limited. Use your own provider before production.',
    matches: (p) => /email|mail|smtp|verification/i.test(text(p)),
  },
  {
    title: 'Where to find and edit my invoices',
    summary: 'Plan & invoices, with the company name and VAT number.',
    matches: (p) => p.category === 'billing' || /invoice|facture|vat/i.test(text(p)),
  },
  {
    title: 'Add members and change roles',
    summary: 'Owner, Admin, Developer, Billing and Viewer: what each can do.',
    matches: (p) => p.category === 'members' || /member|seat|role/i.test(text(p)),
  },
]

export const articlesFor = (probe: Probe, limit = 3): Article[] =>
  RULES.filter((r) => r.matches(probe))
    .slice(0, limit)
    .map(({ title, summary }) => ({ title, summary }))
