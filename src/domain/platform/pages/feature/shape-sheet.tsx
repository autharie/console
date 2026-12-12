import { useState } from 'react'

import { platformActions, usePlatformDataPlanes, useShapeOptions } from '@/api/platform.api'
import { Callout } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { checkShape, sameShape, shapeForm, shapeLine, type ShapeForm } from '../../adapters/shape'
import { attempt, messageOf } from '../../notify'
import { ShapeFields } from '../ui/shape-fields'
import { SheetScope } from './sheet-scope'

export function ShapeSheet({ id }: { id: string }) {
  const planes = usePlatformDataPlanes()
  const plane = planes.data?.find((candidate) => candidate.id === id)
  const query = useShapeOptions(plane?.region ?? '')
  const [edits, setEdits] = useState<Partial<ShapeForm>>({})
  const [pending, setPending] = useState(false)
  const applied = plane?.shape ?? null
  const options = query.data
  const form = applied ? { ...shapeForm(applied), ...edits } : null
  const check = options && form && applied ? checkShape(form, options, applied.max_nodes) : null
  const unchanged = Boolean(check?.shape && applied && sameShape(check.shape, applied))

  const submit = async () => {
    if (pending || !plane || !check?.shape) return
    const { shape } = check
    setPending(true)
    await attempt(async () => {
      await platformActions.reshapeDataPlane(plane.id, shape)
      closeLayer()
      toast(`${plane.name} is changing shape`)
    })
    setPending(false)
  }

  return (
    <SheetScope>
      <SheetFrame
        title='Change shape'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button
              variant='pri'
              onClick={submit}
              disabled={pending || !check || Boolean(check.blocker) || unchanged}
            >
              Change shape
            </Button>
          </>
        }
      >
        {plane && applied ? (
          <p className='mt-0 mb-4 text-[13.5px] text-muted-foreground'>
            {plane.name} runs {shapeLine(applied)}. The platform applies the new shape in the
            background and the plane keeps running meanwhile.
          </p>
        ) : null}
        {options && form && check && applied ? (
          <ShapeFields
            options={options}
            form={form}
            check={check}
            applied={applied}
            onChange={(patch) => setEdits((current) => ({ ...current, ...patch }))}
          />
        ) : query.error ? (
          <Callout tone='er' icon='alert'>
            {messageOf(query.error)}
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
