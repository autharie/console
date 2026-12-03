export type Choice = { value: string; label: string }

export const toChoices = (values: ReadonlyArray<string>): Choice[] =>
  values.map((v) => ({ value: v, label: v }))
