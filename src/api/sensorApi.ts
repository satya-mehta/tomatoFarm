import type { SensorReading } from '../data/mockData'

export type SensorSnapshot = {
  latest: SensorReading | null
  readings: SensorReading[]
}

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const apiBaseUrl = (
  configuredApiBaseUrl || `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api`
).replace(/\/+$/, '')

export async function fetchSensorSnapshot(signal?: AbortSignal): Promise<SensorSnapshot> {
  const response = await fetch(`${apiBaseUrl}/readings?limit=500&rangeHours=24`, {
    cache: 'no-store',
    signal,
  })
  if (!response.ok) {
    throw new Error(`Sensor API returned HTTP ${response.status}.`)
  }

  const snapshot: unknown = await response.json()
  if (!isSensorSnapshot(snapshot)) {
    throw new Error('Sensor API returned an invalid readings response.')
  }
  return snapshot
}

function isSensorReading(value: unknown): value is SensorReading {
  if (!value || typeof value !== 'object') return false
  const reading = value as Record<string, unknown>
  return (
    typeof reading.deviceId === 'string' &&
    typeof reading.timestamp === 'string' &&
    Number.isFinite(reading.soilMoisture) &&
    Number.isFinite(reading.temperature) &&
    Number.isFinite(reading.humidity) &&
    Number.isFinite(reading.soilPH) &&
    Number.isFinite(reading.nitrogen) &&
    Number.isFinite(reading.phosphorus) &&
    Number.isFinite(reading.potassium) &&
    Number.isFinite(reading.rainProbability)
  )
}

function isSensorSnapshot(value: unknown): value is SensorSnapshot {
  if (!value || typeof value !== 'object') return false
  const snapshot = value as Record<string, unknown>
  return (
    (snapshot.latest === null || isSensorReading(snapshot.latest)) &&
    Array.isArray(snapshot.readings) &&
    snapshot.readings.every(isSensorReading)
  )
}
