import { createElement } from 'react'

import { closeLayer, registerSheet, toast } from '@/components/mockup/layer'

import { PROFILE, SESSIONS } from './data/profile'
import { ProfileSheet } from './pages/ui/profile-sheet'

registerSheet('profile', () =>
  createElement(ProfileSheet, {
    initial: { first: PROFILE.first, last: PROFILE.last },
    email: PROFILE.email,
    sessions: SESSIONS,
    onSave: () => {
      closeLayer()
      toast('Profile saved')
    },
  })
)
