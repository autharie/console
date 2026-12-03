const SAFE_TOKEN = /^[A-Za-z0-9._~-]+$/

export const shellQuote = (value: string): string =>
  SAFE_TOKEN.test(value) ? value : `'${value.replaceAll("'", `'\\''`)}'`

export const installCommand = (secret: string): string =>
  `curl -sfL https://get.autharie.cloud/operator | TOKEN=${shellQuote(secret)} sh -`
