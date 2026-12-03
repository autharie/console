import type { SelectOption } from './simple-select'

export const plainOptions = (values: string[]): SelectOption[] =>
  values.map((v) => ({ value: v, label: v }))
