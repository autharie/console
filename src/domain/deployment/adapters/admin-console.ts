export const adminConsoleUrl = (host: string): string | null =>
  host ? `https://${host}/realms/master/overview` : null
