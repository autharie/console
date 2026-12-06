export const CODE_MAX = 64

const CODE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const isValidCode = (code: string) => code.length <= CODE_MAX && CODE.test(code)

export const slugFromTitle = (title: string): string =>
  title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, CODE_MAX)
    .replace(/-+$/, '')

export const sanitizeCode = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, CODE_MAX)
