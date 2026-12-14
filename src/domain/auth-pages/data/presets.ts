import { createNode } from '../model/create-node'
import type { BlockNode, PresetDef } from '../types'

const heading = (content: string) => createNode('heading', { content })
const text = (content: string) => createNode('text', { content })
const submit = (content: string) => createNode('submit_button', { content })

const card = (
  head: BlockNode[],
  body: BlockNode[],
  foot: BlockNode[] = [],
  maxw = 440
): BlockNode =>
  createNode('card', {
    p: { maxw, align: 'center' },
    c: [
      createNode('card-header', { c: head }),
      createNode('card-content', { c: body }),
      createNode('card-footer', { c: foot }),
    ],
  })

const stack = (children: BlockNode[], align: string, gap: number): BlockNode =>
  createNode('container', {
    p: { dir: 'column', gap, pad: 0, align, w: 100 },
    c: children,
  })

const preset = (
  id: string,
  label: string,
  description: string,
  build: () => BlockNode[]
): PresetDef => ({ id, label, description, build })

export const PRESETS: ReadonlyArray<PresetDef> = [
  preset('sign-in-card', 'Sign-in card', 'Email, password and the usual links.', () => [
    card(
      [heading('Welcome back'), text('Sign in to your account.')],
      [
        createNode('form_error_banner'),
        createNode('email_input'),
        createNode('password_input'),
        submit('Continue'),
        createNode('forgot_password_link'),
        createNode('register_link'),
      ]
    ),
  ]),
  preset('register-card', 'Register card', 'First and last name, email, password twice.', () => [
    card(
      [heading('Create your account'), text('It only takes a minute.')],
      [
        createNode('form_error_banner'),
        createNode('first_name_input'),
        createNode('last_name_input'),
        createNode('email_input'),
        createNode('password_input'),
        createNode('password_confirm_input'),
        submit('Create account'),
        createNode('back_to_login_link', { content: 'Already have an account? Sign in' }),
      ],
      [],
      480
    ),
  ]),
  preset('totp-card', 'Two-factor card', 'Asks for the code from an authenticator app.', () => [
    card(
      [heading('Two-step verification'), text('Enter the code from your authenticator app.')],
      [createNode('form_error_banner'), createNode('totp_input'), submit('Verify')]
    ),
  ]),
  preset('forgot-password-card', 'Forgot password card', 'Asks for the email.', () => [
    card(
      [heading('Forgot your password?'), text('We will email you a link to choose a new one.')],
      [
        createNode('form_error_banner'),
        createNode('email_input'),
        submit('Send reset link'),
        createNode('back_to_login_link'),
      ]
    ),
  ]),
  preset('reset-password-card', 'Reset password card', 'New password twice.', () => [
    card(
      [heading('Choose a new password'), text('Use at least 12 characters.')],
      [
        createNode('form_error_banner'),
        createNode('password_input', { content: 'New password' }),
        createNode('password_confirm_input', { content: 'Confirm new password' }),
        submit('Save password'),
      ]
    ),
  ]),
  preset(
    'magic-link-request-card',
    'Magic link request card',
    'Asks for the email to send a link to.',
    () => [
      card(
        [heading('Sign in without a password'), text('We will email you a magic link.')],
        [
          createNode('email_input'),
          submit('Send magic link'),
          createNode('passkey_button', { content: 'Use a passkey instead' }),
        ]
      ),
    ]
  ),
  preset(
    'magic-link-verify-card',
    'Magic link check card',
    'Landing page of the emailed link.',
    () => [
      card(
        [heading('Almost there'), text('Confirm that you want to sign in on this device.')],
        [createNode('form_error_banner'), submit('Sign me in')]
      ),
    ]
  ),
  preset('verify-email-card', 'Verify email card', 'Asks to confirm the address.', () => [
    card(
      [heading('Check your inbox'), text('We sent you a link to confirm your email address.')],
      [submit('Resend the email'), createNode('back_to_login_link')]
    ),
  ]),
  preset(
    'email-verified-card',
    'Email verified card',
    'Shown once the address is confirmed.',
    () => [
      card(
        [heading('Email verified'), text('Thank you. Your address is confirmed.')],
        [
          createNode('button', {
            content: 'Continue to sign in',
            p: { href: '/', variant: 'primary', full: 1 },
          }),
        ]
      ),
    ]
  ),
  preset('totp-setup-card', 'Authenticator setup card', 'QR code, secret and first code.', () => [
    card(
      [
        heading('Set up your authenticator'),
        text('Scan the code, then enter the 6 digits it shows.'),
      ],
      [
        createNode('totp_qr_code'),
        createNode('totp_secret'),
        createNode('totp_input'),
        submit('Activate'),
      ],
      [],
      480
    ),
  ]),
  preset('device-verify-card', 'Device code card', 'Enter the code shown on the device.', () => [
    card(
      [heading('Connect a device'), text('Enter the code shown on your device.')],
      [
        createNode('form_error_banner'),
        createNode('user_code_input'),
        createNode('device_approve_button'),
        createNode('device_deny_button'),
      ]
    ),
  ]),
  preset('device-verify-branded-card', 'Device code, branded', 'Same, with a logo on top.', () => [
    card(
      [
        createNode('image'),
        heading('Connect a device'),
        text('Enter the code shown on your device.'),
      ],
      [
        createNode('user_code_input'),
        createNode('device_approve_button'),
        createNode('device_deny_button'),
      ]
    ),
  ]),
  preset('device-verified-card', 'Device approved card', 'Result of approving a device.', () => [
    card(
      [heading('Device approved'), text('You can close this window and go back to your device.')],
      []
    ),
  ]),
  preset('consent-card', 'Consent card', 'Scopes an application asks for.', () => [
    card(
      [heading('Authorise access'), createNode('consent_scopes')],
      [createNode('consent_allow_button'), createNode('consent_deny_button')]
    ),
  ]),
  preset(
    'account-chooser-card',
    'Account chooser card',
    'Pick which account to continue with.',
    () => [
      card(
        [heading('Choose an account'), text('Continue as one of your accounts.')],
        [
          createNode('account_list'),
          createNode('back_to_login_link', { content: 'Use another account' }),
        ]
      ),
    ]
  ),
  preset('passwordless-card', 'Passwordless card', 'Magic link and passkey only.', () => [
    card(
      [heading('Sign in without a password'), text('Use a passkey or a link sent by email.')],
      [createNode('email_input'), createNode('magic_link_button'), createNode('passkey_button')]
    ),
  ]),
  preset('social-only-card', 'Social-only card', 'Only the identity providers.', () => [
    card(
      [heading('Sign in'), text('Pick the account you use at work.')],
      [createNode('identity_providers')]
    ),
  ]),
  preset('centered-header', 'Centered header', 'Heading and subtitle. Drop above a form.', () => [
    stack(
      [createNode('image'), heading('Acme Santé'), text('Your health account in one place.')],
      'center',
      6
    ),
  ]),
  preset('or-continue-with', '“Or continue with” block', 'Divider and identity providers.', () => [
    stack(
      [createNode('divider'), text('Or continue with'), createNode('identity_providers')],
      'stretch',
      12
    ),
  ]),
]
