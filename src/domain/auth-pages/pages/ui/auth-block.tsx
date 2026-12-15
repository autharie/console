import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { typeLabel } from '../../model/tree'
import { clampNumber, colourOr, isImageSource, textAlignOf } from '../../model/values'
import type { BlockNode } from '../../types'
import { BlockTools } from './block-tools'
import { useEditor } from './editor-context'
import { EditableText } from './editable-text'
import { ProviderIcon } from './provider-icon'

const hover =
  '[&:hover:not(:has([data-nid]:hover))]:outline-1 [&:hover:not(:has([data-nid]:hover))]:-outline-offset-1 [&:hover:not(:has([data-nid]:hover))]:outline-dashed [&:hover:not(:has([data-nid]:hover))]:outline-brand'

const selectedRing = 'outline-2! -outline-offset-2! outline-solid! outline-brand!'

const hatch =
  'bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(91_60_230/0.09)_6px_12px)]'

const buttonLook = {
  primary: 'bg-[var(--pc)] text-white',
  secondary: 'bg-[rgb(128_128_128/0.18)] text-[var(--ptx)]',
  outline: 'border border-[rgb(128_128_128/0.4)] text-[var(--ptx)]',
} as const

type ButtonVariant = keyof typeof buttonLook

const isVariant = (v: string | undefined): v is ButtonVariant =>
  v === 'primary' || v === 'secondary' || v === 'outline'

const emptyZone =
  'm-0 grid min-h-14 place-items-center rounded-md border border-dashed border-neutral-300 font-sans text-[12.5px] text-neutral-500'

const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4'] as const
const UNSIZED_HEADING = 16

const SAMPLE_PROVIDERS = ['Google', 'GitHub']

const providerButton =
  'flex w-full items-center gap-3 rounded-[var(--pr)] border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm font-medium text-[#1E212A]'

const separatorLine = 'h-px flex-1 bg-[var(--ptx)] opacity-30'

const extraText = (node: BlockNode, key: string, fallback: string): string => {
  const value = node.x?.props?.[key]
  return typeof value === 'string' && value !== '' ? value : fallback
}

const SAMPLE_APP = 'Patient portal'

const ACCOUNTS = [
  { name: 'Camille Roux', email: 'camille.roux@gmail.com' },
  { name: 'Dr Anne Leclerc', email: 'a.leclerc@clinique-sud.fr' },
]

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)

const QR_CELLS = Array.from({ length: 441 }, (_, i) => ({
  x: i % 21,
  y: Math.trunc(i / 21),
})).filter(({ x, y }) => {
  const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
  if (!finder) return (x * 7 + y * 13 + x * y) % 5 < 2
  const eyeA = x > 1 && x < 5 && y > 1 && y < 5
  const eyeB = x > 15 && x < 19 && y > 1 && y < 5
  const eyeC = x > 1 && x < 5 && y > 15 && y < 19
  return (
    x % 6 === 0 ||
    y % 6 === 0 ||
    x === 0 ||
    eyeA ||
    eyeB ||
    eyeC ||
    x === 6 ||
    x === 20 ||
    x === 14 ||
    y === 20 ||
    y === 14
  )
})

type ShellProps = {
  node: BlockNode
  dir?: 'row' | 'column'
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

function Shell({ node, dir, className, style, children }: ShellProps) {
  const editor = useEditor()
  const selected = editor?.selectedId === node.id
  const isContainer = dir !== undefined
  return (
    <div
      data-nid={editor ? node.id : undefined}
      data-ct={editor && isContainer ? node.type : undefined}
      data-dir={editor && isContainer ? dir : undefined}
      data-leaf={isContainer ? undefined : ''}
      className={cn(
        'relative min-w-0',
        !isContainer && 'w-full',
        editor && hover,
        selected && selectedRing,
        className
      )}
      style={style}
    >
      {selected ? <BlockTools node={node} /> : null}
      {children}
    </div>
  )
}

type ButtonProps = { label: string; variant: ButtonVariant; full: boolean; lead?: ReactNode }

function Button({ label, variant, full, lead }: ButtonProps) {
  return (
    <div
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-[calc(var(--pr)*0.6)] px-4 text-center text-sm font-medium',
        buttonLook[variant],
        full ? 'w-full' : 'w-auto'
      )}
    >
      {lead}
      {label}
    </div>
  )
}

const flexAlignOf = (ta: string | undefined): CSSProperties['alignItems'] =>
  ta === 'center' ? 'center' : ta === 'right' ? 'flex-end' : 'flex-start'

const CARD_PADDING = 24
const CARD_GAP = 20

const flexColumn = (gap: number, extra?: CSSProperties): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  gap,
  ...extra,
})

type Props = { node: BlockNode; hideErrors: boolean }

export function AuthBlock({ node, hideErrors }: Props) {
  const editor = useEditor()
  const p = node.p
  const content = node.content ?? ''
  const kids = node.c ?? []
  const selected = editor?.selectedId === node.id
  const body = (
    <>
      {kids.map((child) => (
        <AuthBlock key={child.id} node={child} hideErrors={hideErrors} />
      ))}
      {editor && !kids.length ? <div className={emptyZone}>Drop blocks here</div> : null}
    </>
  )
  const text = (
    as: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'div',
    className: string,
    style?: CSSProperties
  ) => (
    <EditableText
      as={as}
      value={content}
      editable={Boolean(selected)}
      className={className}
      style={style}
      caretPoint={editor?.caretPoint}
      onChange={(value) => editor?.onText(node.id, value)}
    />
  )

  switch (node.type) {
    case 'container': {
      const align = ['flex-start', 'center', 'flex-end', 'stretch'].includes(p.align ?? '')
        ? p.align
        : 'stretch'
      const dir = p.dir === 'row' ? 'row' : 'column'
      return (
        <Shell
          node={node}
          dir={dir}
          style={{
            display: 'flex',
            flexDirection: dir,
            gap: clampNumber(p.gap, 12, 0, 60),
            padding: clampNumber(p.pad, 0, 0, 80),
            alignItems: align,
            width: `${clampNumber(p.w, 100, 10, 100)}%`,
            background: p.bg ? colourOr(p.bg, 'transparent') : undefined,
            borderRadius: clampNumber(p.r, 0, 0, 40),
          }}
        >
          {body}
        </Shell>
      )
    }
    case 'card':
      return (
        <Shell
          node={node}
          dir='column'
          className='w-full rounded-[var(--pr)] border border-[rgb(128_128_128/0.28)] bg-[var(--pcard)] text-[var(--ptx)] shadow-[0_8px_24px_rgba(0,0,0,0.07)]'
          style={{
            ...flexColumn(CARD_GAP, { padding: CARD_PADDING }),
            maxWidth: clampNumber(p.maxw, 440, 260, 720),
            margin: p.align === 'left' ? '0 auto 0 0' : '0 auto',
          }}
        >
          {body}
        </Shell>
      )
    case 'card-header':
      return (
        <Shell
          node={node}
          dir='column'
          style={flexColumn(clampNumber(p.gap, 6, 0, 40), {
            textAlign: textAlignOf(p.ta),
            alignItems: flexAlignOf(p.ta),
          })}
        >
          {body}
        </Shell>
      )
    case 'card-content':
      return (
        <Shell node={node} dir='column' style={flexColumn(clampNumber(p.gap, 12, 0, 40))}>
          {body}
        </Shell>
      )
    case 'card-footer':
      return (
        <Shell
          node={node}
          dir='column'
          style={flexColumn(clampNumber(p.gap, 8, 0, 40), {
            textAlign: textAlignOf(p.ta),
            alignItems: flexAlignOf(p.ta),
          })}
        >
          {body}
        </Shell>
      )
    case 'heading': {
      const level = clampNumber(p.level, 2, 1, 4)
      return (
        <Shell node={node}>
          {text(HEADING_TAGS[level - 1], 'm-0 leading-tight text-[var(--ptx)]', {
            fontSize:
              p.fs === undefined ? UNSIZED_HEADING : clampNumber(p.fs, UNSIZED_HEADING, 8, 96),
            fontWeight: clampNumber(p.fw, 500, 300, 800),
            color: p.color ? colourOr(p.color, 'inherit') : undefined,
            textAlign: textAlignOf(p.ta),
          })}
        </Shell>
      )
    }
    case 'text':
      return (
        <Shell node={node}>
          {text('p', cn('m-0 leading-normal text-[var(--ptx)]', !p.color && 'opacity-[0.72]'), {
            fontSize: clampNumber(p.fs, 14, 10, 28),
            color: p.color ? colourOr(p.color, 'inherit') : undefined,
            textAlign: textAlignOf(p.ta),
          })}
        </Shell>
      )
    case 'image': {
      const size = clampNumber(p.w, 48, 8, 400)
      const radius = clampNumber(p.r, 8, 0, 60)
      return (
        <Shell node={node} style={{ textAlign: textAlignOf(p.align) }}>
          {isImageSource(p.src) ? (
            <img
              src={p.src}
              alt={p.alt ?? ''}
              className='inline-block h-auto max-w-full align-top'
              style={{ width: size, borderRadius: radius }}
            />
          ) : (
            <span
              className='inline-grid place-items-center bg-[var(--pc)] font-medium text-white'
              style={{ width: size, height: size, borderRadius: radius }}
            >
              AS
            </span>
          )}
        </Shell>
      )
    }
    case 'spacer':
      return (
        <Shell
          node={node}
          className={editor ? hatch : undefined}
          style={{ height: clampNumber(p.h, 16, 2, 120) }}
        />
      )
    case 'divider':
      return (
        <Shell node={node} className='py-1'>
          <div
            className='mx-auto border-t-[rgb(128_128_128/0.35)] border-solid'
            style={{
              borderTopWidth: clampNumber(p.th, 1, 1, 6),
              width: `${clampNumber(p.w, 100, 10, 100)}%`,
            }}
          />
        </Shell>
      )
    case 'button':
      return (
        <Shell node={node}>
          <Button
            label={content}
            variant={isVariant(p.variant) ? p.variant : 'outline'}
            full={Boolean(p.full)}
          />
        </Shell>
      )
    case 'username_input':
    case 'first_name_input':
    case 'last_name_input':
    case 'email_input':
    case 'password_input':
    case 'password_confirm_input':
    case 'totp_input':
    case 'user_code_input':
    case 'input':
      return (
        <Shell node={node}>
          <div className='grid gap-1.5'>
            <div className='text-[13px] font-medium'>{content}</div>
            <div className='flex h-[38px] items-center rounded-[calc(var(--pr)*0.5)] border border-[rgb(128_128_128/0.4)] px-3 text-sm text-[rgb(128_128_128/0.9)]'>
              {p.type === 'password' ? '••••••••' : p.ph}
            </div>
            {p.helper ? <div className='text-xs opacity-65'>{p.helper}</div> : null}
          </div>
        </Shell>
      )
    case 'submit_button':
      return (
        <Shell node={node}>
          <Button label={content} variant='primary' full={Boolean(p.full)} />
        </Shell>
      )
    case 'consent_allow_button':
    case 'device_approve_button':
      return (
        <Shell node={node}>
          <Button label={content} variant='primary' full />
        </Shell>
      )
    case 'consent_deny_button':
    case 'device_deny_button':
      return (
        <Shell node={node}>
          <Button label={content} variant='outline' full />
        </Shell>
      )
    case 'passkey_button':
      return (
        <Shell node={node}>
          <Button label={`🔑 ${content}`} variant='outline' full />
        </Shell>
      )
    case 'magic_link_button':
      return (
        <Shell node={node}>
          <Button label={`✉ ${content}`} variant='outline' full />
        </Shell>
      )
    case 'forgot_password_link':
    case 'register_link':
    case 'back_to_login_link':
      return <Shell node={node}>{text('div', 'text-center text-[13px] text-[var(--pc)]')}</Shell>
    case 'identity_providers':
      return (
        <Shell node={node}>
          <div className='mb-3 flex items-center gap-2 text-[13px] text-[var(--ptx)]'>
            <span className={separatorLine} />
            {extraText(node, 'separatorLabel', 'Or continue with')}
            <span className={separatorLine} />
          </div>
          <div className='grid gap-3'>
            {SAMPLE_PROVIDERS.map((name) => (
              <div key={name} className={providerButton}>
                <span className='grid size-6 flex-none place-items-center'>
                  <ProviderIcon provider={name} />
                </span>
                <span className='flex-1 truncate text-left'>
                  {extraText(node, 'buttonLabel', 'Continue with')} {name}
                </span>
                <span className='text-xs opacity-60'>→</span>
              </div>
            ))}
          </div>
        </Shell>
      )
    case 'form_error_banner':
      return hideErrors ? null : (
        <Shell node={node}>
          <div className='rounded-md border border-dashed border-[#D9472B] bg-[#D9472B]/10 px-2.5 py-2 text-[12.5px] text-[#D9472B]'>
            Form errors appear here, for example “Invalid email or password”.
          </div>
        </Shell>
      )
    case 'consent_scopes':
      return (
        <Shell node={node}>
          <div className='mb-2.5 text-center text-sm'>
            <b>{SAMPLE_APP}</b> {content}
          </div>
          <ul className='m-0 grid gap-1 rounded-lg border border-[rgb(128_128_128/0.3)] py-3 pr-3 pl-7 text-[13px]'>
            <li>Read your profile</li>
            <li>Read your appointments</li>
            <li>Stay signed in (offline access)</li>
          </ul>
        </Shell>
      )
    case 'device_consent':
      return (
        <Shell node={node}>
          <div className='text-center text-sm'>
            <b>Practitioner TV</b> {content}
          </div>
        </Shell>
      )
    case 'account_list':
      return (
        <Shell node={node}>
          {ACCOUNTS.map((account) => (
            <div
              key={account.email}
              className='mb-2 flex items-center gap-3 rounded-lg border border-[rgb(128_128_128/0.3)] p-2.5 text-[13px]'
            >
              <span className='inline-grid size-8 place-items-center rounded-full bg-[var(--pc)] text-xs font-medium text-white'>
                {initials(account.name)}
              </span>
              <span>
                <b>{account.name}</b>
                <br />
                <small className='text-xs opacity-65'>{account.email}</small>
              </span>
            </div>
          ))}
        </Shell>
      )
    case 'totp_qr_code':
      return (
        <Shell node={node}>
          <svg
            viewBox='0 0 21 21'
            width={132}
            height={132}
            shapeRendering='crispEdges'
            className='mx-auto block rounded-lg bg-white p-1.5'
          >
            {QR_CELLS.map(({ x, y }) => (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                className='fill-neutral-900'
              />
            ))}
          </svg>
        </Shell>
      )
    case 'totp_secret':
      return (
        <Shell node={node}>
          <div className='rounded-md bg-[rgb(128_128_128/0.14)] p-2 text-center font-mono text-[13px] tracking-[0.08em]'>
            JBSW Y3DP EHPK 3PXP
          </div>
        </Shell>
      )
    case 'foreign':
      return (
        <Shell node={node}>
          <div className={emptyZone}>
            <span className='font-mono'>{typeLabel(node)}</span>
            <span>Made in FerrisKey. Locked here.</span>
          </div>
        </Shell>
      )
  }
}
