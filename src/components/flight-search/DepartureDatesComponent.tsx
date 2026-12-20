import dayjs, { type Dayjs } from 'dayjs'
import Stack from '@mui/material/Stack'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import Switch from '@mui/material/Switch'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'

// The departure dates chosen, as plain dates ('2026-09-14'), or null for none.
// Both ends are included: to the 14th means up to the end of the 14th.
export type DepartureDates = {
  from: string | null
  to: string | null
  // Without a from date, whether the list starts with the earliest flight
  // rather than now. With a from date it makes no difference
  includePast: boolean
}

type Props = {
  // What to show as chosen; the host owns it
  value: DepartureDates
  // Each change, with both dates as they would be after it
  onChange: (value: DepartureDates) => void
}

// A picker's value as a plain date, or null if empty or not a whole date yet
// (while typing, the picker reports invalid dates)
function toPlainDate(d: Dayjs | null): string | null {
  if (d === null || !d.isValid()) {
    return null
  }
  return d.format('YYYY-MM-DD')
}

// A plain date as a picker's value
function toDayjs(date: string | null): Dayjs | null {
  return date === null ? null : dayjs(date)
}

// Choosing a range of departure dates; either end may be left empty. Without
// a from date the list starts now, unless past flights are switched on.
// Only displays and reports changes; the host decides when to search.
export default function DepartureDatesComponent({ value, onChange }: Props) {
  const from = toDayjs(value.from)

  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <DatePicker
        label="Departing from"
        value={from}
        onChange={(d) => onChange({ ...value, from: toPlainDate(d) })}
        slotProps={{ field: { clearable: true } }}
      />
      <DatePicker
        label="Departing to"
        value={toDayjs(value.to)}
        // No earlier than the from date
        minDate={from ?? undefined}
        onChange={(d) => onChange({ ...value, to: toPlainDate(d) })}
        slotProps={{ field: { clearable: true } }}
      />
      {/* Disabled rather than hidden while a from date is set, with a hint,
          so it is clear why it does nothing then */}
      <div>
        <FormControlLabel
          label="Show past flights"
          disabled={from !== null}
          control={
            <Switch
              checked={value.includePast && from === null}
              onChange={(e) => onChange({ ...value, includePast: e.target.checked })}
            />
          }
        />
        {from !== null &&
          <FormHelperText>The from date sets where the list starts</FormHelperText>
        }
      </div>
    </Stack>
  )
}
