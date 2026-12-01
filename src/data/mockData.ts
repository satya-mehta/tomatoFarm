import {
  CloudRain,
  Droplets,
  FlaskConical,
  Leaf,
  ThermometerSun,
  type LucideIcon,
} from 'lucide-react'
import diseaseImage from '../assets/alert-disease.png'
import heatImage from '../assets/alert-heat.png'
import moistureImage from '../assets/alert-moisture.png'

export type SensorReading = {
  label: string
  value: string
  icon: LucideIcon
  color: string
}

export const sensorReadings: SensorReading[] = [
  { label: 'Soil Moisture', value: '68%', icon: Leaf, color: '#16a34a' },
  { label: 'Temperature', value: '21.5°C', icon: ThermometerSun, color: '#f59e0b' },
  { label: 'Humidity', value: '74%', icon: Droplets, color: '#2563eb' },
  { label: 'pH', value: '6.8', icon: FlaskConical, color: '#9333ea' },
  { label: 'NPK', value: '85-62-47', icon: FlaskConical, color: '#0f766e' },
  { label: 'Rain Prob.', value: '12%', icon: CloudRain, color: '#0ea5e9' },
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

export const sensorHistory = [
  { time: '12AM', soilMoisture: 72, temperature: 52, humidity: 28 },
  { time: '4AM', soilMoisture: 76, temperature: 50, humidity: 31 },
  { time: '8AM', soilMoisture: 74, temperature: 45, humidity: 29 },
  { time: '12PM', soilMoisture: 80, temperature: 54, humidity: 32 },
  { time: '4PM', soilMoisture: 79, temperature: 49, humidity: 28 },
  { time: '8PM', soilMoisture: 83, temperature: 47, humidity: 27 },
  { time: '12AM', soilMoisture: 76, temperature: 56, humidity: 31 },
]

export const trendSeries = [
  { color: '#10b981', points: '10,72 60,63 110,68 160,53 210,56 260,47 310,64' },
  { color: '#fb3758', points: '10,111 60,118 110,132 160,108 210,120 260,123 310,104' },
  { color: '#0ea5e9', points: '10,157 60,151 110,154 160,149 210,157 260,161 310,151' },
]

export const historyBars = [61, 76, 72, 64, 81, 92, 88]
export const historyDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
