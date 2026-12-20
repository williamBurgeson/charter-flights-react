import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import 'dayjs/locale/en-gb'
import './index.css'
import App from './App.tsx'

// Time zone support for dayjs, e.g. dayjs.tz('2026-09-14T09:00', 'Asia/Tokyo')
// for 09:00 in Tokyo. timezone needs utc, so utc goes first
dayjs.extend(utc)
dayjs.extend(timezone)

// The date pickers do their date work through dayjs, once for the whole app.
// British locale: dates shown as DD/MM/YYYY, and weeks starting on Monday
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <App />
    </LocalizationProvider>
  </StrictMode>,
)
