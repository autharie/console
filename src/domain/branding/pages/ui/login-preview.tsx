import { DARK_BACKGROUND, PREVIEW_CARD, PREVIEW_HOST } from '../../data/login'
import type { LoginTheme } from '../../types'

type LoginPreviewProps = { theme: LoginTheme }

export function LoginPreview({ theme }: LoginPreviewProps) {
  const palette = theme.background === DARK_BACKGROUND ? PREVIEW_CARD.dark : PREVIEW_CARD.light
  const brand = { background: theme.color }
  return (
    <div
      aria-label='Preview'
      className='sticky top-[68px] overflow-hidden rounded-lg border border-border max-[1100px]:static'
    >
      <div className='flex items-center gap-1.5 overflow-hidden border-b border-border bg-surface px-3 py-2 font-mono text-[11.5px]/4 whitespace-nowrap text-subtle'>
        <i className='size-2 flex-none rounded-full bg-track' />
        <i className='size-2 flex-none rounded-full bg-track' />
        <i className='size-2 flex-none rounded-full bg-track' />
        <span className='ml-2'>{PREVIEW_HOST}</span>
      </div>
      <div
        className='grid min-h-[440px] place-items-center px-4 py-8'
        style={{ background: theme.background }}
      >
        <div
          className='grid w-[min(340px,100%)] gap-3 rounded-xl px-6 py-7 shadow-lg'
          style={palette}
        >
          <span
            className='grid size-9 place-items-center rounded-lg text-[13px] font-medium text-white'
            style={brand}
          >
            AS
          </span>
          <h3 className='m-0 text-lg/5 font-medium'>Sign in</h3>
          <div className='flex h-[38px] items-center rounded-md border border-current/30 px-2.5 text-[13px] text-[#8a8794]'>
            Email
          </div>
          <div
            className='grid h-[38px] place-items-center rounded-md font-medium text-white'
            style={brand}
          >
            Continue
          </div>
        </div>
      </div>
    </div>
  )
}
