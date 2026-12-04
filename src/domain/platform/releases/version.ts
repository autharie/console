export const isVersion = (value: string): boolean => {
  const parts = value.trim().split(/[-+]/)[0].split('.')
  return parts.length === 3 && parts.every((part) => /^\d+$/.test(part))
}
