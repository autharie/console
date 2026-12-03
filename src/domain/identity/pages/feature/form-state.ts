import { useState } from 'react'

import { toast } from '@/components/mockup/layer'

export type Errors = Record<string, string>

export function useFields<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState<T>(initial)
  const [errors, setErrors] = useState<Errors>({})
  const set = <K extends keyof T>(key: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => (prev[key as string] ? { ...prev, [key as string]: '' } : prev))
  }
  return { values, set, errors, setErrors }
}

type Rule = { key: string; value: string; message: string; test?: (value: string) => boolean }

export function checkRules(rules: Rule[]): Errors {
  const errors: Errors = {}
  rules.forEach(({ key, value, message, test }) => {
    const v = value.trim()
    if (!v || (test && !test(v))) errors[key] = message
  })
  return errors
}

export function reportErrors(errors: Errors, setErrors: (errors: Errors) => void): boolean {
  setErrors(errors)
  if (Object.keys(errors).length) {
    toast('Check the highlighted fields')
    return true
  }
  return false
}
