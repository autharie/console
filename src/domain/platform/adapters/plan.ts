export const PLAN_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'starter', label: 'Starter' },
  { value: 'business', label: 'Business' },
  { value: 'enterprise', label: 'Enterprise' },
] as const

export type PlanValue = (typeof PLAN_OPTIONS)[number]['value']

export const currentPlan = (plan: string): PlanValue | undefined =>
  PLAN_OPTIONS.find((option) => option.value === plan.toLowerCase())?.value
