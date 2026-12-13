import type { SVGProps } from 'react'

type LogoProps = SVGProps<SVGSVGElement>

const SCALEWAY_PATH =
  'M16.605 11.11v5.72a1.77 1.77 0 01-1.54 1.69h-4a1.43 1.43 0 01-1.31-1.22 1.09 1.09 0 010-.18 1.37 1.37 0 011.37-1.36h1.74a1 1 0 001-1v-3.62a1.4 1.4 0 011.18-1.39h.17a1.37 1.37 0 011.39 1.36zm-6.46 1.74V9.26a1 1 0 011-1h1.85a1.37 1.37 0 001.37-1.37 1 1 0 000-.17 1.45 1.45 0 00-1.41-1.2h-3.96a1.81 1.81 0 00-1.58 1.66v5.7a1.37 1.37 0 001.37 1.37h.21a1.4 1.4 0 001.15-1.4zm12-4.29V20a4.53 4.53 0 01-4.15 4h-7.58a8.57 8.57 0 01-8.56-8.57V4.54A4.54 4.54 0 016.395 0h7.18a8.56 8.56 0 018.56 8.56zm-2.74 0a5.83 5.83 0 00-5.82-5.82h-7.19a1.79 1.79 0 00-1.8 1.8v10.89a5.83 5.83 0 005.82 5.8h7.44a1.79 1.79 0 001.54-1.48z'

const ScalewayLogo = (props: LogoProps) => (
  <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden {...props}>
    <path d={SCALEWAY_PATH} />
  </svg>
)

const FallbackLogo = (props: LogoProps) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={1.8}
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden
    {...props}
  >
    <path d='M7 18a4 4 0 01-.5-7.97A5.5 5.5 0 0117 8.5a4.75 4.75 0 01.5 9.5z' />
  </svg>
)

const LOGOS: Readonly<Record<string, (props: LogoProps) => React.JSX.Element>> = {
  scaleway: ScalewayLogo,
}

export function ProviderLogo({ id, ...props }: LogoProps & { id: string }) {
  const Logo = LOGOS[id] ?? FallbackLogo
  return <Logo {...props} />
}
