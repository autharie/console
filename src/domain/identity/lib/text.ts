export const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

export const randomToken = (length: number) =>
  Array.from({ length }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)

export const isRedirectUri = (value: string) => /^[a-z][a-z0-9+.-]*:\/\/\S+/i.test(value)

export const isHttpsUrl = (value: string) => /^https:\/\/[^\s/]+\.[^\s]+/.test(value)

export const isDomain = (value: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(value)

export const isRealmName = (value: string) => /^[a-z0-9-]{1,63}$/.test(value)

export const isRoleName = (value: string) => /^[a-z0-9_-]+$/.test(value)

export const isAgentName = (value: string) => /^[a-z0-9-]+$/.test(value)

export const initialsOf = (value: string) =>
  value
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export const hostOf = (url: string) => url.replace(/^https:\/\//, '')
