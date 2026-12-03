import type { CloudField, Provider, ProviderKey } from '../types'

export const PROVIDERS: Provider[] = [
  {
    key: 'SCW',
    name: 'Scaleway',
    connectedHint: 'Project acme-identity · fr-par',
    setupHint: 'Project ID, access key and secret key',
  },
  {
    key: 'OVH',
    name: 'OVHcloud',
    connectedHint: 'Public Cloud project',
    setupHint: 'Application key, secret and consumer key',
  },
  {
    key: 'AWS',
    name: 'Amazon Web Services',
    connectedHint: 'IAM role with external ID',
    setupHint: 'An IAM role Autharie can assume',
  },
]

export const CLOUD_FIELDS: Record<ProviderKey, CloudField[]> = {
  SCW: [
    { key: 'label', label: 'Label', placeholder: 'acme-identity' },
    { key: 'oid', label: 'Organization ID', placeholder: '3f2b9c1e-…' },
    { key: 'pid', label: 'Project ID', placeholder: '7d1c4e2a-…' },
    { key: 'ak', label: 'Access key', placeholder: 'SCW…' },
    { key: 'sk', label: 'Secret key', secret: true },
  ],
  OVH: [
    { key: 'ak', label: 'Application key' },
    { key: 'sk', label: 'Application secret', secret: true },
    { key: 'ck', label: 'Consumer key', secret: true },
    { key: 'pid', label: 'Project ID' },
  ],
  AWS: [
    {
      key: 'arn',
      label: 'Role ARN',
      placeholder: 'arn:aws:iam::123456789012:role/autharie',
    },
  ],
}

export const CLOUD_REGIONS: Record<ProviderKey, string[]> = {
  SCW: ['fr-par', 'nl-ams', 'pl-waw'],
  OVH: ['GRA', 'SBG', 'DE1'],
  AWS: ['eu-west-3', 'eu-central-1'],
}

export const isProviderKey = (value: string): value is ProviderKey =>
  PROVIDERS.some((p) => p.key === value)
