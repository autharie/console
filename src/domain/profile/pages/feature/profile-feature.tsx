import { closeLayer, toast } from '@/components/mockup/layer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'

import { PROFILE, SESSIONS } from '../../data/profile'
import { ProfileSheet } from '../ui/profile-sheet'

export function ProfileSheetFeature() {
  useClearSheetOnClose(sheetKey('profile'))
  return (
    <ProfileSheet
      initial={{ first: PROFILE.first, last: PROFILE.last }}
      email={PROFILE.email}
      sessions={SESSIONS}
      onSave={() => {
        closeLayer()
        toast('Profile saved')
      }}
    />
  )
}
