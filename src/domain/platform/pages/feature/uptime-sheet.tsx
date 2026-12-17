import { SheetFrame, closeLayer } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { DowntimeSection, UptimeWindows } from './availability'
import { SheetScope } from './sheet-scope'

export function UptimeSheet({ deploymentId }: { deploymentId: string }) {
  return (
    <SheetScope>
      <SheetFrame title='Uptime' footer={<Button onClick={closeLayer}>Close</Button>}>
        <UptimeWindows deploymentId={deploymentId} />
        <DowntimeSection deploymentId={deploymentId} />
      </SheetFrame>
    </SheetScope>
  )
}
