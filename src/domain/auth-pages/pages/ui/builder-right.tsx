import type { ChangeEvent, ReactNode } from 'react'

import { Callout, Field, Icon } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { BLOCK_LIBRARY, ICON_PATHS } from '../../data/blocks'
import { REQUIRED_BLOCKS, pageTypeOf } from '../../data/page-types'
import { PROVIDERS } from '../../data/theme'
import { hasBlock, pathTo, findNode, specLabel } from '../../model/tree'
import type { BlockNode, PageTypeId, PropKey, PropValue, VerticalAlign } from '../../types'
import { ColourField, RangeField, SegField, TextField } from './property-fields'

type Options = ReadonlyArray<readonly [string | number, string]>

const ALIGN: Options = [
  ['left', 'Left'],
  ['center', 'Centre'],
  ['right', 'Right'],
]

type PropsPanelProps = {
  node: BlockNode
  onProp: (key: PropKey, value: PropValue) => void
  onContent: (value: string) => void
  onImageFile: (file: File) => void
  onProvider: (name: string) => void
}

const num = (value: number | undefined, fallback = 0) => value ?? fallback

function fieldsFor(props: PropsPanelProps): ReactNode {
  const { node, onProp, onContent, onImageFile, onProvider } = props
  const p = node.p
  const type = node.type
  const label = <TextField label='Label' value={node.content ?? ''} onChange={onContent} />
  const range = (
    text: string,
    key: PropKey,
    min: number,
    max: number,
    unit: string,
    value: number | undefined,
    fallback = 0
  ) => (
    <RangeField
      label={text}
      min={min}
      max={max}
      unit={unit}
      value={num(value, fallback)}
      onChange={(v) => onProp(key, v)}
    />
  )
  const seg = (
    text: string,
    key: PropKey,
    options: Options,
    value: string | number | undefined
  ) => (
    <SegField label={text} options={options} value={value ?? ''} onPick={(v) => onProp(key, v)} />
  )
  const colour = (text: string, key: PropKey, value: string | undefined, none: boolean) => (
    <ColourField label={text} value={value ?? ''} allowNone={none} onPick={(v) => onProp(key, v)} />
  )
  const note = (text: string) => <p className='my-[12.5px] text-[12.5px]/5 text-subtle'>{text}</p>
  const typing = note('Type directly in the page to change the text.')
  const widthOptions: Options = [
    [0, 'Auto'],
    [1, 'Full'],
  ]

  if (type === 'container') {
    return (
      <>
        {seg(
          'Direction',
          'dir',
          [
            ['column', 'Column'],
            ['row', 'Row'],
          ],
          p.dir
        )}
        {seg(
          'Align',
          'align',
          [
            ['flex-start', 'Start'],
            ['center', 'Centre'],
            ['stretch', 'Stretch'],
          ],
          p.align
        )}
        {range('Gap', 'gap', 0, 48, ' px', p.gap)}
        {range('Padding', 'pad', 0, 64, ' px', p.pad)}
        {range('Width', 'w', 20, 100, ' %', p.w)}
        {range('Max width (0 = none)', 'maxw', 0, 720, ' px', p.maxw)}
        {colour('Background', 'bg', p.bg, true)}
        {range('Corner radius', 'r', 0, 32, ' px', p.r)}
      </>
    )
  }
  if (type === 'card') {
    return (
      <>
        {range('Max width', 'maxw', 280, 640, ' px', p.maxw)}
        {seg(
          'Position',
          'align',
          [
            ['left', 'Left'],
            ['center', 'Centre'],
          ],
          p.align
        )}
        {note('Colours, border and radius come from the theme.')}
      </>
    )
  }
  if (type === 'card-header' || type === 'card-footer') {
    return (
      <>
        {range('Gap', 'gap', 0, 32, ' px', p.gap)}
        {seg('Align', 'ta', ALIGN, p.ta)}
      </>
    )
  }
  if (type === 'card-content') return range('Gap', 'gap', 0, 32, ' px', p.gap)
  if (type === 'heading') {
    return (
      <>
        {seg(
          'Level',
          'level',
          [
            [1, 'H1'],
            [2, 'H2'],
            [3, 'H3'],
            [4, 'H4'],
          ],
          p.level
        )}
        {seg('Align', 'ta', ALIGN, p.ta)}
        {seg(
          'Weight',
          'fw',
          [
            [400, 'Regular'],
            [500, 'Medium'],
            [700, 'Bold'],
          ],
          p.fw
        )}
        {colour('Colour (empty = theme)', 'color', p.color, true)}
        {typing}
      </>
    )
  }
  if (type === 'text') {
    return (
      <>
        {seg('Align', 'ta', ALIGN, p.ta)}
        {range('Size', 'fs', 11, 24, ' px', p.fs)}
        {colour('Colour (empty = theme)', 'color', p.color, true)}
        {typing}
      </>
    )
  }
  if (type === 'image') {
    const upload = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (file) onImageFile(file)
      event.target.value = ''
    }
    return (
      <>
        <TextField
          label='Image URL'
          value={/^data:/.test(p.src ?? '') ? '' : (p.src ?? '')}
          placeholder='https://… or upload'
          onChange={(v) => onProp('src', v)}
        />
        <Field
          label={<span className='sr-only'>Upload</span>}
          hint='Empty shows the realm logo. Under 400 KB.'
        >
          <label
            className={cn(buttonVariants({ size: 'sm' }), 'cursor-pointer justify-self-start')}
          >
            Upload an image
            <input type='file' accept='image/*' hidden onChange={upload} />
          </label>
        </Field>
        <TextField label='Alt text' value={p.alt ?? ''} onChange={(v) => onProp('alt', v)} />
        {range('Width', 'w', 16, 320, ' px', p.w)}
        {seg('Align', 'align', ALIGN, p.align)}
        {range('Corner radius', 'r', 0, 60, ' px', p.r)}
      </>
    )
  }
  if (type === 'spacer') return range('Height', 'h', 4, 96, ' px', p.h)
  if (type === 'divider') {
    return (
      <>
        {range('Thickness', 'th', 1, 6, ' px', p.th)}
        {range('Width', 'w', 10, 100, ' %', p.w)}
      </>
    )
  }
  if (type === 'button') {
    return (
      <>
        {label}
        <TextField
          label='Link'
          value={p.href ?? ''}
          placeholder='https://…'
          onChange={(v) => onProp('href', v)}
        />
        {seg(
          'Style',
          'variant',
          [
            ['primary', 'Primary'],
            ['secondary', 'Secondary'],
            ['outline', 'Outline'],
          ],
          p.variant
        )}
        {seg('Width', 'full', widthOptions, p.full ? 1 : 0)}
      </>
    )
  }
  if (type.endsWith('_input') || type === 'input') {
    return (
      <>
        {label}
        <TextField label='Placeholder' value={p.ph ?? ''} onChange={(v) => onProp('ph', v)} />
        <TextField
          label='Helper text'
          value={p.helper ?? ''}
          onChange={(v) => onProp('helper', v)}
        />
        <Field label='Field name' hint='Sent to the server. It cannot change.'>
          <span className='font-mono text-muted-foreground'>{p.name ?? ''}</span>
        </Field>
      </>
    )
  }
  if (type === 'submit_button') {
    return (
      <>
        {label}
        {seg('Width', 'full', widthOptions, p.full ? 1 : 0)}
      </>
    )
  }
  if (type === 'identity_providers') {
    return (
      <Field label='Providers' hint='Only providers configured on the realm sign in for real.'>
        <div className='flex flex-wrap gap-1.5'>
          {PROVIDERS.map(([name]) => {
            const on = (p.list ?? []).includes(name)
            return (
              <button
                key={name}
                type='button'
                aria-pressed={on}
                onClick={() => onProvider(name)}
                className={cn(
                  'focus-ring inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-2.5 font-mono text-[12.5px] text-muted-foreground transition-colors hover:border-border-strong [&_svg]:size-3.5',
                  on && 'border-brand-container bg-brand-soft text-brand'
                )}
              >
                {on ? <Icon name='check' /> : null}
                {name}
              </button>
            )
          })}
        </div>
      </Field>
    )
  }
  if (type === 'consent_scopes') {
    return (
      <>
        <TextField label='Sentence' value={node.content ?? ''} onChange={onContent} />
        {note('The application name and its scopes are filled in when the page is served.')}
      </>
    )
  }
  if (
    type === 'form_error_banner' ||
    type === 'account_list' ||
    type === 'totp_qr_code' ||
    type === 'totp_secret'
  ) {
    return (
      <p className='text-13 text-subtle'>
        This block fills itself in when the page is served. Nothing to set.
      </p>
    )
  }
  return label
}

const crumb =
  'cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-0.5 text-[12.5px] text-muted-foreground hover:bg-muted'

type RightProps = PropsPanelProps & {
  tree: BlockNode[]
  onSelect: (id: string | null) => void
  onDuplicate: () => void
  onDelete: () => void
}

function PropertiesPanel(props: RightProps) {
  const { node, tree, onSelect } = props
  const path = pathTo(tree, node.id) ?? [node.id]
  return (
    <>
      <div className='flex flex-wrap items-center gap-0.5 border-b border-border px-3 py-2.5 text-[12.5px]'>
        <button type='button' className={crumb} onClick={() => onSelect(null)}>
          Page
        </button>
        {path.map((id, k) => {
          const last = k === path.length - 1
          const type = findNode(tree, id)?.node.type
          return (
            <span key={id} className='contents'>
              <span className='text-subtle'>›</span>
              <button
                type='button'
                className={cn(crumb, last && 'font-medium text-brand')}
                onClick={() => onSelect(id)}
              >
                {type ? BLOCK_LIBRARY[type].label : id}
              </button>
            </span>
          )
        })}
      </div>
      <div className='p-4'>
        <h2 className='mb-4 text-[15px]/5 font-medium'>{BLOCK_LIBRARY[node.type].label}</h2>
        {fieldsFor(props)}
        <div className='mt-2 flex gap-2 border-t border-border pt-4'>
          <Button size='sm' onClick={props.onDuplicate}>
            <Icon name='copy' />
            Duplicate
          </Button>
          <Button size='sm' variant='outlineDanger' onClick={props.onDelete}>
            <Icon d={ICON_PATHS.trash} />
            Delete
          </Button>
        </div>
      </div>
    </>
  )
}

type DocPanelProps = {
  pageType: PageTypeId
  tree: BlockNode[]
  verticalAlign: VerticalAlign
  themeDest: Target
  onVerticalAlign: (va: VerticalAlign) => void
  onReset: () => void
}

function DocPanel({
  pageType,
  tree,
  verticalAlign,
  themeDest,
  onVerticalAlign,
  onReset,
}: DocPanelProps) {
  const page = pageTypeOf(pageType)
  const required = REQUIRED_BLOCKS[pageType]
  const missing = required.filter((spec) => !hasBlock(tree, spec)).length
  return (
    <div className='p-4'>
      <h2 className='mb-4 text-[15px]/5 font-medium'>{page.label}</h2>
      <p className='-mt-2 mb-4 text-13 text-muted-foreground'>{page.description}</p>
      <Field label='Vertical position'>
        <Segmented
          value={verticalAlign}
          onValueChange={onVerticalAlign}
          options={[
            { value: 'center', label: 'Centre' },
            { value: 'top', label: 'Top' },
          ]}
        />
      </Field>
      <div className='mt-2 border-t border-border pt-5'>
        <h2 className='mb-4 text-[15px]/5 font-medium'>Required blocks</h2>
        <p className='mb-4 text-13 text-muted-foreground'>
          The theme cannot go live until every page has them.
        </p>
        <ul className='m-0 grid list-none gap-1.5 p-0 text-[13.5px]/5'>
          {required.map((spec) => {
            const ok = hasBlock(tree, spec)
            return (
              <li key={spec} className='flex items-center gap-2'>
                <Icon name={ok ? 'check' : 'x'} className={ok ? 'text-ok' : 'text-er'} />
                <span>{specLabel(spec)}</span>
              </li>
            )
          })}
        </ul>
        {missing ? (
          <Callout tone='wa' icon='tri' className='mt-3'>
            {missing} required block{missing > 1 ? 's are' : ' is'} missing.
          </Callout>
        ) : (
          <Callout tone='ok' icon='okc' className='mt-3'>
            This page has everything it needs.
          </Callout>
        )}
      </div>
      <div className='mt-6 border-t border-border pt-5'>
        <h2 className='mb-4 text-[15px]/5 font-medium'>Colours and fonts</h2>
        <p className='mb-4 text-13 text-muted-foreground'>
          They come from the theme and apply to every page.
        </p>
        <NavLink dest={themeDest} className={cn(buttonVariants({ size: 'sm' }))}>
          Open theme
        </NavLink>
      </div>
      <div className='mt-2 flex gap-2 border-t border-border pt-4'>
        <Button size='sm' variant='outlineDanger' onClick={onReset}>
          Reset page to default
        </Button>
      </div>
    </div>
  )
}

export function BuilderRight({
  selected,
  doc,
}: {
  selected: RightProps | null
  doc: DocPanelProps
}) {
  return selected ? <PropertiesPanel {...selected} /> : <DocPanel {...doc} />
}
