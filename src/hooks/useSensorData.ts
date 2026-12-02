import { useEffect, useState } from 'react'
import { fetchSensorSnapshot } from '../api/sensorApi'
import { mockSensorHistory } from '../data/mockData'
import type { SensorReading } from '../data/mockData'

export type SensorConnection = 'connecting' | 'connected' | 'waiting' | 'offline'

export function useSensorData() {
  const [readings, setReadings] = useState<SensorReading[]>(mockSensorHistory)
  const [connection, setConnection] = useState<SensorConnection>('connecting')
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    let timeoutId = 0

    const refresh = async () => {
      try {
        const snapshot = await fetchSensorSnapshot(controller.signal)
        if (!active) return

        if (snapshot.latest) {
          setReadings(snapshot.readings.length ? snapshot.readings : [snapshot.latest])
          setLastUpdated(snapshot.latest.timestamp)
          const ageMs = Date.now() - Date.parse(snapshot.latest.timestamp)
          setConnection(ageMs <= 60_000 ? 'connected' : 'waiting')
          setErrorMessage(null)
        } else {
          setConnection('waiting')
          setErrorMessage(null)
        }
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return
        setConnection('offline')
        setErrorMessage(error instanceof Error ? error.message : 'Unable to reach the sensor API.')
      } finally {
        if (active) timeoutId = window.setTimeout(() => void refresh(), 2_000)
      }
    }

    void refresh()

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeoutId)
    }
  }, [])

  return { readings, connection, lastUpdated, errorMessage }
}
