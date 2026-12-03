import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  extend: {
    theme: { shadow: ['seg', 'knob', 'pop', 'sheet', 'spl', 'modal'] },
    classGroups: { 'font-size': [{ text: ['13', '12-5'] }] },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
