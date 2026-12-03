import type { EmailTemplate } from '../types'

export const TEMPLATE_ID = {
  verify: 'a3f1c2d0-5b7e-4a19-8c42-6d0e9b1f7a01',
  reset: 'a3f1c2d0-5b7e-4a19-8c42-6d0e9b1f7a02',
  invitation: 'a3f1c2d0-5b7e-4a19-8c42-6d0e9b1f7a03',
  device: 'a3f1c2d0-5b7e-4a19-8c42-6d0e9b1f7a04',
} as const

export const TEMPLATES: EmailTemplate[] = [
  {
    id: TEMPLATE_ID.verify,
    name: 'Verify email',
    subject: 'Confirm your email for Acme Santé',
    edited: 'Nov 20',
    body: 'Hello {{user.first_name}},\n\nConfirm your email to finish creating your Acme Santé account.\n\n{{verify_url}}\n\nThe link expires in 24 hours.',
    preheader: 'One click to confirm your address.',
    variables: ['user.first_name', 'verify_url', 'org.name', 'realm.name'],
    doc: null,
  },
  {
    id: TEMPLATE_ID.reset,
    name: 'Reset password',
    subject: 'Reset your Acme Santé password',
    edited: 'Nov 20',
    body: 'Hello {{user.first_name}},\n\nClick the link below to choose a new password. It expires in 30 minutes.\n\n{{reset_url}}\n\nIf you did not ask for this, ignore this email.',
    preheader: 'This link works for 30 minutes.',
    variables: ['user.first_name', 'reset_url', 'org.name', 'realm.name'],
    doc: null,
  },
  {
    id: TEMPLATE_ID.invitation,
    name: 'Invitation',
    subject: 'You are invited to Acme Santé',
    edited: 'Default',
    body: 'Hello,\n\n{{inviter.name}} invited you to Acme Santé.\n\n{{invite_url}}\n\nThe invitation expires in 7 days.',
    preheader: 'Join your team on {{org.name}}.',
    variables: ['inviter.name', 'invite_url', 'org.name', 'realm.name'],
    doc: null,
  },
  {
    id: TEMPLATE_ID.device,
    name: 'New device sign-in',
    subject: 'New sign-in to your account',
    edited: 'Default',
    body: 'Hello {{user.first_name}},\n\nSomeone signed in to your account from {{device}} in {{location}}.\n\nNot you? Reset your password: {{reset_url}}',
    preheader: 'Check this was you.',
    variables: ['user.first_name', 'device', 'location', 'reset_url', 'org.name'],
    doc: null,
  },
]
