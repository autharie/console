import type { Device, MailDoc } from '../../types'
import { MailNodeView } from './mail-render'
import type { RenderContext } from './render-context'

const PAGE_BACKGROUND = '#F4F2F5'
const FONT_STACK = 'Roboto, Helvetica, Arial, sans-serif'

type MailCanvasProps = {
  doc: MailDoc
  device: Device
  ctx: RenderContext
}

export function MailCanvas({ doc, device, ctx }: MailCanvasProps) {
  return (
    <div
      data-role='page'
      className='flex min-h-full flex-col items-center px-6 pt-11 pb-30 max-[900px]:px-3 max-[900px]:pb-24'
      style={{ background: PAGE_BACKGROUND, fontFamily: FONT_STACK }}
    >
      <div
        data-role='mail'
        data-dev={device}
        className='group/mail w-[600px] max-w-full text-[15px] data-[dev=mobile]:w-80 data-[dev=tablet]:w-120'
        style={{ color: '#221F27' }}
      >
        {doc.root.length ? (
          doc.root.map((section) => <MailNodeView key={section.id} node={section} ctx={ctx} />)
        ) : (
          <div className='rounded-xl border-2 border-dashed border-border-strong bg-background px-4 py-12 text-center text-sm text-muted-foreground'>
            Drag a section or a block here, or pick a preset on the left.
          </div>
        )}
      </div>
    </div>
  )
}
