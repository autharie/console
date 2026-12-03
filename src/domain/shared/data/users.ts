import { userId } from './ids'
import type { User } from '../types'

const u = (
  index: number,
  name: string,
  email: string,
  status: User['status'],
  statusLabel: string,
  mfa: string,
  lastSignIn: string,
  created: string
): User => ({ id: userId(index), name, email, status, statusLabel, mfa, lastSignIn, created })

export const USERS: User[] = [
  u(0, 'Camille Roux', 'camille.roux@gmail.com', 'ok', 'Active', 'Passkey', '4 min ago', 'Jan 12'),
  u(1, 'Mehdi Benali', 'm.benali@outlook.fr', 'ok', 'Active', 'TOTP', '1 h ago', 'Feb 3'),
  u(
    2,
    'Sophie Lambert',
    'sophie.lambert@free.fr',
    'wa',
    'Email not verified',
    '—',
    'Never',
    'Today'
  ),
  u(3, 'Julien Morel', 'julien.morel@gmail.com', 'er', 'Locked', '—', 'Yesterday', 'Mar 22'),
  u(4, 'Inès Garcia', 'ines.garcia@laposte.net', 'ok', 'Active', 'Passkey', '2 days ago', 'Apr 9'),
  u(5, 'Thomas Faure', 't.faure@orange.fr', 'ok', 'Active', '—', '3 days ago', 'May 17'),
  u(
    6,
    'Dr Anne Leclerc',
    'a.leclerc@clinique-sud.fr',
    'ok',
    'Active',
    'TOTP',
    '12 min ago',
    'Jun 1'
  ),
  u(7, 'Paul Girard', 'paul.girard@gmail.com', 'ok', 'Active', 'Passkey', '5 h ago', 'Jul 3'),
  u(8, 'Chloé Bernard', 'chloe.b@free.fr', 'ok', 'Active', 'TOTP', 'Yesterday', 'Jul 19'),
  u(
    9,
    'Lucas Petit',
    'lucas.petit@outlook.fr',
    'wa',
    'Email not verified',
    '—',
    'Never',
    'Yesterday'
  ),
  u(10, 'Emma Dubois', 'emma.dubois@laposte.net', 'ok', 'Active', '—', '4 days ago', 'Aug 8'),
  u(11, 'Hugo Lefèvre', 'h.lefevre@orange.fr', 'ok', 'Active', 'Passkey', '2 h ago', 'Sep 1'),
  u(12, 'Léa Moreau', 'lea.moreau@gmail.com', 'er', 'Locked', '—', 'Today', 'Sep 12'),
  u(13, 'Nathan Roux', 'nathan.roux@sfr.fr', 'ok', 'Active', 'TOTP', '6 days ago', 'Oct 2'),
]
