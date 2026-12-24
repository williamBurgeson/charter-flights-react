import { useEffect, useState } from 'react'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import './LocationOfferComponent.css'

const secondsToAnswer = 5

// Offers to start from where the user is, and goes away by itself if ignored.
// isLocating: they accepted, and are being found
export default function LocationOfferComponent({ isLocating, onAccept, onDismiss }: {
  isLocating: boolean
  onAccept: () => void
  onDismiss: () => void
}) {
  const [secondsLeft, setSecondsLeft] = useState(secondsToAnswer)

  useEffect(() => {
    if (isLocating) {
      return
    }
    const timer = setTimeout(() => {
      if (secondsLeft > 1) {
        setSecondsLeft(secondsLeft - 1)
      } else {
        onDismiss()
      }
    }, 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft, isLocating, onDismiss])

  return (
    <Paper className="location-offer" elevation={6} role="group" aria-label="Start from where you are">
      <p className="location-offer-question">{isLocating ? 'Finding you...' : 'Start from where you are?'}</p>
      <div className="location-offer-buttons">
        {!isLocating && <Button variant="contained" size="small" onClick={onAccept}>Use my location</Button>}
        <Button size="small" onClick={onDismiss}>{isLocating ? 'Skip' : 'No thanks'}</Button>
      </div>
      {!isLocating &&
        <p className="location-offer-countdown">
          This message will self-destruct in {secondsLeft} {secondsLeft === 1 ? 'second' : 'seconds'}
        </p>
      }
    </Paper>
  )
}
