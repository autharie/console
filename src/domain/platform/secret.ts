const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

export const randomToken = (length: number): string =>
  Array.from({ length }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
