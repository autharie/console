import { FONTS } from '../../data/builder-constants'
import { readColour } from '../../model/node-props'
import { substitute } from '../../model/text'
import type { Device, MailDoc } from '../../types'
import { MailNodeView } from './mail-render'
import type { RenderContext } from './render-context'

const fontStack = (key: string) => (FONTS.find((font) => font.key === key) ?? FONTS[0]).stack

type MailCanvasProps = {
  doc: MailDoc
  device: Device
  ctx: RenderContext
}

export function MailCanvas({ doc, device, ctx }: MailCanvasProps) {
  const preview = !ctx.editing
  return (
    <div
      data-role='page'
      className='flex min-h-full flex-col items-center px-6 pt-11 pb-30 max-[900px]:px-3 max-[900px]:pb-24'
      style={{ background: readColour(doc.bg, '#F4F2F5'), fontFamily: fontStack(doc.font) }}
    >
      <div
        data-role='mail'
        data-dev={device}
        className='group/mail w-[600px] max-w-full text-[15px] data-[dev=mobile]:w-80 data-[dev=tablet]:w-120'
        style={{ color: '#221F27' }}
      >
        {preview ? (
          <div className='mb-4 rounded-lg border border-border bg-background px-4 py-3 font-[Roboto,Helvetica,sans-serif] text-[13px] leading-5 text-foreground'>
            <span className='text-subtle'>From</span> Acme Santé &lt;no-reply@acme-sante.fr&gt;
            <br />
            <b className='font-medium'>{substitute(doc.subject)}</b>
            {doc.pre ? (
              <>
                <br />
                <span className='text-muted-foreground'>{substitute(doc.pre)}</span>
              </>
            ) : null}
          </div>
        ) : null}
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
