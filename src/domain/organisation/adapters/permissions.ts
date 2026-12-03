import { hasPermission } from '@/domain/shared/adapters/permissions'

const bit = (n: number) => 1n << BigInt(n)

export const PERM = {
  viewOrganisation: bit(0),
  manageOrganisation: bit(1),
  viewInstances: bit(2),
  createInstances: bit(3),
  manageInstances: bit(4),
  deleteInstances: bit(5),
  viewMembers: bit(6),
  inviteMembers: bit(7),
  manageMembers: bit(8),
  kickMembers: bit(9),
  viewRoles: bit(10),
  manageRoles: bit(11),
  viewBilling: bit(12),
  manageBilling: bit(13),
  upgradeInstances: bit(14),
  readInstanceLogs: bit(15),
  viewBackups: bit(16),
  manageBackups: bit(17),
} as const

const all = (...bits: bigint[]) => bits.reduce((mask, b) => mask | b, 0n)

export const PERMISSION_BITS: ReadonlyArray<{ label: string; bits: bigint }> = [
  { label: 'View deployments', bits: all(PERM.viewOrganisation, PERM.viewInstances) },
  {
    label: 'Create and delete deployments',
    bits: all(PERM.createInstances, PERM.deleteInstances),
  },
  {
    label: 'Operate deployments',
    bits: all(PERM.upgradeInstances, PERM.readInstanceLogs, PERM.viewBackups, PERM.manageBackups),
  },
  { label: 'Manage identities', bits: PERM.manageInstances },
  {
    label: 'Manage members and roles',
    bits: all(
      PERM.viewMembers,
      PERM.inviteMembers,
      PERM.manageMembers,
      PERM.kickMembers,
      PERM.viewRoles,
      PERM.manageRoles
    ),
  },
  { label: 'View and manage billing', bits: all(PERM.viewBilling, PERM.manageBilling) },
]

export const maskOfLabels = (labels: ReadonlyArray<string>): bigint =>
  PERMISSION_BITS.filter((p) => labels.includes(p.label)).reduce((acc, p) => acc | p.bits, 0n)

export const labelsOfMask = (mask: bigint): string[] =>
  PERMISSION_BITS.filter((p) => (mask & p.bits) === p.bits).map((p) => p.label)

export const can = (mask: bigint | undefined, bit: bigint) =>
  mask === undefined || hasPermission(mask, bit)

export const missingPermissionMessage = (action: string) =>
  `You do not have the permission to ${action}`
