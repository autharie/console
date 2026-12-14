import { DEFAULT_ACCENT } from '../data/builder-constants'
import type { EmailType } from '../adapters/template'
import type { MailDoc, MailNode, NodeProps, SectionPreset } from '../types'
import { createNode } from './factory'

const section = (
  bg: string,
  py: number,
  px: number,
  children: MailNode[],
  radius = 0
): MailNode => {
  const node = createNode('section')
  Object.assign(node.p, { bg, py, px, r: radius })
  const [column] = node.c ?? []
  if (column) column.c = children
  return node
}

const text = (html: string, props: NodeProps = {}): MailNode => {
  const node = createNode('text')
  node.html = html
  Object.assign(node.p, props)
  return node
}

const button = (label: string, href: string, props: NodeProps = {}): MailNode => {
  const node = createNode('button')
  Object.assign(node.p, { label, href }, props)
  return node
}

export function sectionPreset(kind: SectionPreset): MailNode {
  if (kind === 'hdr') {
    return section(DEFAULT_ACCENT, 28, 24, [
      text('Your company', { color: '#FFFFFF', align: 'center', fs: 18, fw: 500, py: 8 }),
    ])
  }
  if (kind === 'ftr') {
    return section('#F4F2F5', 20, 24, [
      text('Your company · Your address', { fs: 12, color: '#8E8C9A', align: 'center' }),
      text('You receive this email because of activity on your account.', {
        fs: 12,
        color: '#8E8C9A',
        align: 'center',
      }),
    ])
  }
  if (kind === 'cta') {
    return section('#FFFFFF', 32, 32, [
      text('A short headline', { fs: 22, fw: 500, lh: 1.3, py: 4 }),
      text('One or two sentences that say what to do next.'),
      button('Take action', '#'),
    ])
  }
  const two = section('#FFFFFF', 24, 24, [text('Left column', { fs: 14 })])
  const right = createNode('column')
  right.c = [text('Right column', { fs: 14 })]
  two.c?.push(right)
  return two
}

const heading = (value: string) => text(value, { fs: 22, fw: 500, lh: 1.3, py: 4 })
const paragraph = (value: string) => text(value)
const small = (value: string) => text(value, { fs: 13, color: '#8E8C9A', py: 4 })

const bodies: Record<EmailType, () => MailNode[]> = {
  reset_password: () => [
    heading('Reset your password'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Click the button below to choose a new password.'),
    button('Choose a new password', '{{reset_link}}'),
    createNode('divider'),
    small('If you did not ask for this, ignore this email.'),
  ],
  magic_link: () => [
    heading('Your sign-in link'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Click the button below to sign in. The link works once.'),
    button('Sign in', '{{magic_link}}'),
    small('If you did not ask for this, ignore this email.'),
  ],
  email_verification: () => [
    heading('Confirm your email'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Confirm your email address to finish setting up your account.'),
    button('Confirm my email', '{{verification_link}}'),
    small('If you did not create an account, ignore this email.'),
  ],
}

export function presetDoc(type: EmailType): MailDoc {
  return {
    root: [sectionPreset('hdr'), section('#FFFFFF', 32, 32, bodies[type]()), sectionPreset('ftr')],
  }
}
