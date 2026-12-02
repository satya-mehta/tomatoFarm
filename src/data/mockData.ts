import diseaseImage from '../assets/alert-disease.png'
import heatImage from '../assets/alert-heat.png'
import moistureImage from '../assets/alert-moisture.png'

export type SensorReading = {
  deviceId: string
  timestamp: string
  soilMoisture: number
  temperature: number
  humidity: number
  soilPH: number
  nitrogen: number
  phosphorus: number
  potassium: number
  rainProbability: number
}

const demoDeviceId = 'demo-esp8266'
const demoTimestamp = (hoursAgo: number) =>
  new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString()

export const mockSensorHistory: SensorReading[] = [
  { deviceId: demoDeviceId, timestamp: demoTimestamp(24), soilMoisture: 72, temperature: 22, humidity: 68, soilPH: 6.7, nitrogen: 82, phosphorus: 61, potassium: 46, rainProbability: 10 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(20), soilMoisture: 76, temperature: 19, humidity: 72, soilPH: 6.8, nitrogen: 84, phosphorus: 62, potassium: 47, rainProbability: 8 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(16), soilMoisture: 74, temperature: 21, humidity: 70, soilPH: 6.8, nitrogen: 84, phosphorus: 62, potassium: 47, rainProbability: 12 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(12), soilMoisture: 80, temperature: 25, humidity: 64, soilPH: 6.8, nitrogen: 85, phosphorus: 62, potassium: 47, rainProbability: 16 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(8), soilMoisture: 79, temperature: 24, humidity: 66, soilPH: 6.8, nitrogen: 85, phosphorus: 62, potassium: 47, rainProbability: 14 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(4), soilMoisture: 83, temperature: 23, humidity: 71, soilPH: 6.8, nitrogen: 85, phosphorus: 62, potassium: 47, rainProbability: 12 },
  { deviceId: demoDeviceId, timestamp: demoTimestamp(0), soilMoisture: 68, temperature: 21.5, humidity: 74, soilPH: 6.8, nitrogen: 85, phosphorus: 62, potassium: 47, rainProbability: 12 },
]

export type AlertItem = {
  id: string
  title: string
  description: string
  time: string
  image: string
  tone: 'danger' | 'info' | 'warning'
}

export const alerts: AlertItem[] = [
  {
    id: 'blight',
    title: 'Disease Alert',
    description: 'Early Blight Likely\nConfidence 87%',
    time: '2h ago',
    image: diseaseImage,
    tone: 'danger',
  },
  {
    id: 'moisture',
    title: 'Soil Moisture',
    description: 'Consider irrigation\nschedule soon',
    time: '3h ago',
    image: moistureImage,
    tone: 'info',
  },
  {
    id: 'temperature',
    title: 'High Temp...',
    description: 'Expected peak 32°C\nmidday...',
    time: '5h ago',
    image: heatImage,
    tone: 'warning',
  },
]

export const quickInsights = [
  'Soil moisture is ideal for active tomato cultivation.',
  'Weather conditions are favorable for pollination.',
  'No immediate pesticide intervention required.',
]

export const historicalSummary = {
  averageMoisture: '71%',
  wateringEfficiency: '94.8%',
}

export const historyBars = [61, 76, 72, 64, 81, 92, 88]
export const historyDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const historyTemperatures = [22, 24, 23, 26, 25, 27, 24]
