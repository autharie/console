const LOGO_PATHS =
  '<path fill-rule="evenodd" d="M20 232 V128 C20 66 68 24 128 24 C188 24 236 66 236 128 V232 Z M62 134 C62 104 92 96 128 96 C164 96 194 104 194 134 C194 166 164 184 128 184 C92 184 62 166 62 134 Z M62 74 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0 Z M154 74 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0 Z"/><circle cx="82" cy="78" r="11"/><circle cx="174" cy="78" r="11"/><path d="M108 112 Q128 102 148 112 Q148 132 128 140 Q108 132 108 112 Z"/>'

export const logoDataUri = (colour: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg width="256" height="256" fill="${colour}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${LOGO_PATHS}</svg>`
  )

export const DEFAULT_LOGO_COLOUR = '#5B3CE6'
export const FALLBACK_IMAGE_COLOUR = '#8E8C9A'
