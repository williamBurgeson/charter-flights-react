import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import 'dayjs/locale/en-gb'
import './index.css'
import App from './App.tsx'

// The date pickers do their date work through dayjs, once for the whole app.
// British locale: dates shown as DD/MM/YYYY, and weeks starting on Monday
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <App />
    </LocalizationProvider>
  </StrictMode>,
)
