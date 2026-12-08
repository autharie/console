import { closeLayer, toast } from '@/components/mockup/layer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { useSession } from '@/store/session'

import { ProfileSheet } from '../ui/profile-sheet'

export function ProfileSheetFeature() {
  useClearSheetOnClose(sheetKey('profile'))
  const { user } = useSession()
  if (!user) return null
  return (
    <ProfileSheet
      initial={{ first: user.first, last: user.last }}
      email={user.email}
      onSave={() => {
        closeLayer()
        toast('Profile saved')
      }}
    />
  )
}
