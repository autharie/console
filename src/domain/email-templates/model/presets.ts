import { DEFAULT_LOGO_COLOUR, logoDataUri } from '../data/logo'
import { TEMPLATE_ID } from '../data/templates'
import type { EmailTemplate, MailDoc, MailNode, NodeProps, SectionPreset } from '../types'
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

const image = (props: NodeProps): MailNode => {
  const node = createNode('image')
  Object.assign(node.p, props)
  return node
}

export function sectionPreset(kind: SectionPreset, brand = DEFAULT_LOGO_COLOUR): MailNode {
  if (kind === 'hdr') {
    return section(brand, 28, 24, [
      image({ src: logoDataUri('#FFFFFF'), w: 44, alt: 'Logo', py: 0 }),
      text('Acme Santé', { color: '#FFFFFF', align: 'center', fs: 16, fw: 500, py: 8 }),
    ])
  }
  if (kind === 'ftr') {
    return section('#F4F2F5', 20, 24, [
      text('Acme Santé · 14 rue de la Paix, 75002 Paris', {
        fs: 12,
        color: '#8E8C9A',
        align: 'center',
      }),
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
      button('Take action', '{{verify_url}}', { bg: brand }),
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

const bodies: Record<string, () => MailNode[]> = {
  [TEMPLATE_ID.verify]: () => [
    heading('Confirm your email'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Confirm your email to finish creating your {{org.name}} account.'),
    button('Confirm my email', '{{verify_url}}'),
    small('The link expires in 24 hours.'),
  ],
  [TEMPLATE_ID.reset]: () => [
    heading('Reset your password'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Click the button below to choose a new password. It expires in 30 minutes.'),
    button('Choose a new password', '{{reset_url}}'),
    createNode('divider'),
    small('If you did not ask for this, ignore this email.'),
  ],
  [TEMPLATE_ID.invitation]: () => [
    heading('You are invited'),
    paragraph('{{inviter.name}} invited you to {{org.name}}.'),
    button('Accept the invitation', '{{invite_url}}'),
    small('The invitation expires in 7 days.'),
  ],
  [TEMPLATE_ID.device]: () => [
    heading('New sign-in to your account'),
    paragraph('Hello {{user.first_name}},'),
    paragraph('Someone signed in from <b>{{device}}</b> in {{location}}.'),
    paragraph('Not you? Reset your password now.'),
    button('Reset my password', '{{reset_url}}', { bg: '#D9472B' }),
  ],
}

export function presetDoc(template: EmailTemplate): MailDoc {
  const body = bodies[template.id]?.() ?? []
  return {
    subject: template.subject,
    pre: template.preheader,
    bg: '#F4F2F5',
    font: 'roboto',
    brand: DEFAULT_LOGO_COLOUR,
    root: [sectionPreset('hdr'), section('#FFFFFF', 32, 32, body), sectionPreset('ftr')],
  }
}

export function startingDoc(template: EmailTemplate): MailDoc {
  const saved: MailDoc | null = template.doc ? JSON.parse(template.doc) : null
  const doc = saved ?? presetDoc(template)
  return { ...doc, subject: template.subject }
}
