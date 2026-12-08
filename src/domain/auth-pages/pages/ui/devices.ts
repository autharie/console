export type Device = 'desktop' | 'tablet' | 'mobile'

export const DEVICES: ReadonlyArray<{ value: Device; label: string }> = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'mobile', label: 'Mobile' },
]
