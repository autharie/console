import type { CSSProperties } from 'react'

/* Icon paths, copied from the mockup's `I` map (docs/mockup/autharie-console.html:749). */
export const ICON = {
  chev: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  down: 'M6 9l6 6 6-6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  x: 'M6 6l12 12M18 6 6 18',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  alert: 'M12 8v5M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  info: 'M12 11v5M12 8h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  check: 'M5 12l5 5 9-10',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  back: 'M15 18l-6-6 6-6',
  server: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',
  up: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16V8M8.5 11.5 12 8l3.5 3.5',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  palette: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.5-1-1.5-1-3 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6',
  pen: 'M5 19l4-1 10-10-3-3L6 15zM14 6l3 3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  key: 'M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11 12l9-9M16 7l3 3',
  flag: 'M5 21V4h11l-2 4 2 4H5',
  okc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5',
  xc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  tri: 'M12 9v4M12 17h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
} as const

export type IconName = keyof typeof ICON

type IconProps = { name?: IconName; d?: string; style?: CSSProperties; className?: string }

/** Mirror of the mockup's `ic(d, st)` helper: 16px stroke icon, class `i`. */
export function Icon({ name, d, style, className }: IconProps) {
  return (
    <svg
      className={className ? `i ${className}` : 'i'}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      style={style}
      aria-hidden='true'
    >
      <path d={d ?? (name ? ICON[name] : '')} />
    </svg>
  )
}

/** Real Autharie symbol (brand kit logos/mono/symbol-mono-5b3ce6.svg), tinted by `currentColor`. */
export function Logo() {
  return (
    <svg fill='currentColor' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'>
      <rect x='4' y='134' width='38' height='6' rx='3' />
      <rect x='4' y='154' width='38' height='6' rx='3' />
      <rect x='214' y='134' width='38' height='6' rx='3' />
      <rect x='214' y='154' width='38' height='6' rx='3' />
      <circle cx='34' cy='96' r='10' />
      <circle cx='222' cy='96' r='10' />
      <path d='M34 186 C8 190 0 220 14 234 C28 240 44 232 48 222 Z' />
      <path d='M222 186 C248 190 256 220 242 234 C228 240 212 232 208 222 Z' />
      <path
        fillRule='evenodd'
        d='M28 226 V128 C28 70 72 34 128 34 C184 34 228 70 228 128 V226 Z M68 130 C68 104 96 96 128 96 C160 96 188 104 188 130 C188 162 160 176 128 176 C96 176 68 162 68 130 Z M76 226 C80 198 104 188 128 188 C152 188 176 198 180 226 Z M73 76 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 Z M153 76 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 Z'
      />
      <circle cx='88' cy='78' r='8' />
      <circle cx='168' cy='78' r='8' />
      <path d='M112 110 Q128 102 144 110 Q144 124 128 130 Q112 124 112 110 Z' />
      <path
        d='M128 130 V140 M104 140 Q116 152 128 140 Q140 152 152 140'
        fill='none'
        stroke='currentColor'
        strokeWidth='5'
        strokeLinecap='round'
      />
    </svg>
  )
}

export function Sep() {
  return (
    <span className='sep'>
      <svg width='14' height='15' viewBox='0 0 14 15'>
        <path
          fill='currentColor'
          d='M10.049.05a.656.656 0 0 1 .358.855l-5.6 13.6a.656.656 0 0 1-1.213-.498l5.6-13.6a.654.654 0 0 1 .855-.357'
        />
      </svg>
    </span>
  )
}
