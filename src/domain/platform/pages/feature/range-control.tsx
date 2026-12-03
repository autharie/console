import { RangePicker } from '../ui/range-picker'
import { selectionOf, type RangeValue } from '../../range'

type RangeSearch = { range?: RangeValue; from?: string; to?: string }

export function RangeControl({
  search,
  update,
}: {
  search: RangeSearch
  update: (patch: RangeSearch) => void
}) {
  return (
    <RangePicker
      selection={selectionOf(search)}
      onPreset={(range) =>
        update({ range: range === '30d' ? undefined : range, from: undefined, to: undefined })
      }
      onCustom={(from, to) => update({ range: 'custom', from, to })}
    />
  )
}
