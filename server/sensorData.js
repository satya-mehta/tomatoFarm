export const MAX_HISTORY_SIZE = 10_000

const sensorRanges = {
  soilMoisture: [35, 85],
  temperature: [18, 35],
  humidity: [35, 90],
  soilPH: [5.5, 7.5],
  nitrogen: [20, 120],
  phosphorus: [15, 100],
  potassium: [20, 120],
  rainProbability: [0, 100],
}

export function validateReading(reading) {
  if (!reading || typeof reading !== 'object' || Array.isArray(reading)) {
    return 'Reading must be a JSON object.'
  }

  if (
    typeof reading.deviceId !== 'string' ||
    reading.deviceId.trim().length === 0 ||
    reading.deviceId.length > 64
  ) {
    return 'deviceId must be a non-empty string no longer than 64 characters.'
  }

  for (const [field, [minimum, maximum]] of Object.entries(sensorRanges)) {
    const value = reading[field]
    if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
      return `${field} must be a number between ${minimum} and ${maximum}.`
    }
  }

  return null
}

export function createReadingRecord(reading, receivedAt = new Date().toISOString()) {
  return {
    deviceId: reading.deviceId.trim(),
    timestamp: receivedAt,
    soilMoisture: reading.soilMoisture,
    temperature: reading.temperature,
    humidity: reading.humidity,
    soilPH: reading.soilPH,
    nitrogen: reading.nitrogen,
    phosphorus: reading.phosphorus,
    potassium: reading.potassium,
    rainProbability: reading.rainProbability,
  }
}
