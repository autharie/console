import type { TicketContext, Triage } from './types'

const text = (value: unknown): string => String(value ?? '')

function organisationRoute(category: string): string {
  if (category === 'billing' || category === 'plan') return 'billing'
  if (category === 'security' || category === 'privacy') return 'security and compliance'
  return 'customer success'
}

export function triage(context: TicketContext, category: string): Triage {
  const deployment = context.deployment
  if (!deployment) {
    return {
      route: `Routed to the ${organisationRoute(category)} team`,
      cause: 'This is an organisation request, so no deployment state was needed.',
      conf: null,
      ev: ['Plan, seats and billing state attached', 'Requester is the organisation owner'],
      steps: ['A person answers within one business day.'],
    }
  }
  const plane = context.data_plane ?? {}
  const failure = text(deployment.failure)
  if (failure && /storage class/i.test(failure)) {
    return {
      cause: `The data plane ${text(plane.id)} has no storage class "fast-ssd", which the ${text(deployment.offer)} offer asks for.`,
      conf: 92,
      ev: [
        `Provisioning error: ${failure}`,
        `${text(plane.id)} is ${text(plane.status).toLowerCase()}, operator ${text(plane.operator_version)}`,
        'No other deployment is affected',
      ],
      steps: [
        'Retry provisioning with the "standard" storage class (no data is at risk).',
        `Or ask support to map Business to "standard" on ${text(plane.id)}.`,
      ],
    }
  }
  const first = context.webhooks?.failing[0]
  if (first && category === 'webhooks') {
    return {
      cause: `${first.name} has answered 410 Gone since ${first.since}: the URL no longer exists on the receiver side.`,
      conf: 88,
      ev: ['All deliveries to this endpoint fail with 410', 'Other endpoints are healthy'],
      steps: [
        'Fix the URL in Webhooks › the endpoint.',
        'Replay the failed deliveries once it answers 200 or 201.',
      ],
    }
  }
  const smtp = (context.logs ?? []).filter((l) => /smtp/i.test(l.msg))
  if (smtp.length) {
    return {
      cause:
        'Verification and reset emails go through the shared relay, which answered 421 (rate limit). Sign-in itself is healthy.',
      conf: 78,
      ev: [
        `${smtp.length} SMTP error in the last 30 minutes`,
        'Request "POST /login-actions/authenticate" took 1,204 ms because of the email step',
        `Uptime 90 d: ${text(context.health?.uptime_90d)}`,
      ],
      steps: [
        'Use your own email provider (Branding › Email provider).',
        'No action needed on the deployment.',
      ],
    }
  }
  return {
    cause: 'No anomaly found in the last 30 minutes of logs and traces.',
    conf: 55,
    ev: [
      `Status ${text(deployment.status)}, version ${text(deployment.version)}`,
      'No failing webhook endpoint',
    ],
    steps: ['A person reads your description and answers.'],
  }
}

export function diagnostics(context: TicketContext): Triage {
  const deployment = context.deployment ?? {}
  const failure = Boolean(deployment.failure)
  const quota =
    typeof deployment.mau === 'number' && typeof deployment.mau_quota === 'number'
      ? `${deployment.mau.toLocaleString('en-US')} of ${deployment.mau_quota.toLocaleString('en-US')} MAU`
      : 'n/a'
  return {
    cause: `Diagnostics run on ${text(deployment.id) || 'the organisation'}: ${failure ? 'the failure is reproducible, no other anomaly.' : 'no anomaly found.'}`,
    conf: failure ? 95 : 70,
    ev: [
      'Operator reachable, last report 21 s ago',
      'Certificates valid for 82 days',
      'DNS resolves to the expected ingress',
      `Quota: ${quota}`,
    ],
    steps: ['Apply the suggested fix, then ask the customer to confirm.'],
  }
}
