import { useState } from 'react'
import {
  historyBars,
  historyDays,
  historyTemperatures,
} from '../data/mockData'
import type { SensorReading } from '../data/mockData'

const trendSeries = [
  { key: 'soilMoisture', label: 'Soil Moisture', color: '#10b981', unit: '%' },
  { key: 'temperature', label: 'Temperature', color: '#fb3758', unit: '°C' },
  { key: 'humidity', label: 'Humidity', color: '#0ea5e9', unit: '%' },
] as const

type TooltipEntry = {
  label: string
  value: string
  color: string
}

function ChartTooltip({
  title,
  entries,
  left,
}: {
  title: string
  entries: TooltipEntry[]
  left: number
}) {
  return (
    <div aria-live="polite" className="chart-tooltip" role="status" style={{ left: `${left}%` }}>
      <strong>{title}</strong>
      {entries.map((entry) => (
        <span className="chart-tooltip__row" key={entry.label}>
          <i style={{ backgroundColor: entry.color }} />
          {entry.label}
          <b>{entry.value}</b>
        </span>
      ))}
    </div>
  )
}

function formatTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function TrendChart({ readings, range }: { readings: SensorReading[]; range: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const chartReadings =
    readings.length <= 7
      ? readings
      : Array.from({ length: 7 }, (_, index) =>
          readings[Math.round((index * (readings.length - 1)) / 6)],
        )
  const activeReading = activeIndex === null ? null : chartReadings[activeIndex]
  const pointX = (index: number) =>
    chartReadings.length < 2 ? 160 : 10 + (index * 300) / (chartReadings.length - 1)
  const activeX = activeIndex === null ? 0 : pointX(activeIndex)
  const axisReadings =
    chartReadings.length <= 5
      ? chartReadings
      : [0, 0.25, 0.5, 0.75, 1].map((fraction) =>
          chartReadings[Math.round(fraction * (chartReadings.length - 1))],
        )

  return (
    <div className="trend-chart">
      <div className="chart-y-labels" aria-hidden="true">
        <span>100</span>
        <span>75</span>
        <span>50</span>
        <span>25</span>
        <span>0</span>
      </div>
      <div className="trend-chart__plot">
        <svg
          aria-label={`${range} soil moisture, temperature and humidity trend`}
          className="trend-chart__svg"
          onPointerLeave={() => setActiveIndex(null)}
          preserveAspectRatio="none"
          role="group"
          viewBox="0 0 320 205"
        >
          {[22, 66, 110, 154, 198].map((y) => (
            <line
              key={y}
              x1="0"
              x2="320"
              y1={y}
              y2={y}
              stroke="#e8eef4"
              strokeDasharray={y === 198 ? undefined : '3 4'}
            />
          ))}
          {activeIndex !== null && (
            <line
              className="chart-crosshair"
              x1={activeX}
              x2={activeX}
              y1="22"
              y2="198"
            />
          )}
          {trendSeries.map((series) => {
            const points = chartReadings.map((reading, index) => ({
              x: pointX(index),
              y: 198 - (
                series.key === 'temperature'
                  ? ((reading.temperature - 10) / 30) * 100
                  : reading[series.key]
              ) * 1.76,
              value: reading[series.key],
              time: reading.timestamp,
            }))

            return (
              <g key={series.key}>
                <polyline
                  fill="none"
                  points={points.map(({ x, y }) => `${x},${y}`).join(' ')}
                  stroke={series.color}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                />
                {points.map((point, index) => (
                  <g key={`${series.key}-${point.time}-${index}`}>
                    <circle
                      aria-label={`${formatTime(point.time)}: ${series.label} ${point.value}${series.unit}`}
                      className="chart-point-hit"
                      cx={point.x}
                      cy={point.y}
                      onBlur={() => setActiveIndex(null)}
                      onFocus={() => setActiveIndex(index)}
                      onPointerEnter={() => setActiveIndex(index)}
                      r="9"
                      role="img"
                      tabIndex={0}
                    />
                    <circle
                      className={`chart-point${activeIndex === index ? ' chart-point--active' : ''}`}
                      cx={point.x}
                      cy={point.y}
                      fill={series.color}
                      r={activeIndex === index ? 4 : 2.4}
                    />
                  </g>
                ))}
              </g>
            )
          })}
        </svg>
        {activeReading && (
          <ChartTooltip
            entries={trendSeries.map((series) => ({
              label: series.label,
              value: `${activeReading[series.key]}${series.unit}`,
              color: series.color,
            }))}
            left={Math.min(78, Math.max(22, (activeX / 320) * 100))}
            title={formatTime(activeReading.timestamp)}
          />
        )}
      </div>
      <div className="chart-x-labels" aria-hidden="true">
        {axisReadings.map((reading, index) => (
          <span key={`${reading.timestamp}-${index}`}>{formatTime(reading.timestamp)}</span>
        ))}
      </div>
    </div>
  )
}

type HistoryChartProps = {
  range: '7D' | '30D' | '90D'
}

function HistoryChart({ range }: HistoryChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const multiplier = range === '7D' ? 1 : range === '30D' ? 1.08 : 0.94
  const bars = historyBars.map((height) => Math.round(height * multiplier))
  const activeX = activeIndex === null ? 0 : 28.5 + activeIndex * 43
  const activeMoisture = activeIndex === null ? null : bars[activeIndex]

  return (
    <div className="history-chart">
      <div className="history-chart__plot">
        <svg
          aria-label={`Historical soil moisture and temperature over ${range}`}
          className="history-chart__svg"
          onPointerLeave={() => setActiveIndex(null)}
          preserveAspectRatio="none"
          role="group"
          viewBox="0 0 320 150"
        >
          {[30, 70, 110, 145].map((y) => (
            <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#edf2f7" />
          ))}
          {bars.map((height, index) => {
            const x = 16 + index * 43
            const moisture = bars[index]
            const temperature = historyTemperatures[index]
            return (
              <g key={historyDays[index]}>
                <rect
                  aria-label={`${historyDays[index]}: soil moisture ${moisture}%, temperature ${temperature}°C`}
                  className={`history-chart__bar${activeIndex === index ? ' history-chart__bar--active' : ''}`}
                  height={height}
                  onBlur={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onPointerEnter={() => setActiveIndex(index)}
                  role="img"
                  rx="5"
                  tabIndex={0}
                  width="25"
                  x={x}
                  y={142 - height}
                />
                <circle
                  aria-label={`${historyDays[index]}: soil moisture ${moisture}%, temperature ${temperature}°C`}
                  className="chart-point-hit"
                  cx={x + 12.5}
                  cy={42 - (temperature - 20) * 3}
                  onBlur={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onPointerEnter={() => setActiveIndex(index)}
                  r="8"
                  role="img"
                  tabIndex={0}
                />
              </g>
            )
          })}
          <polyline
            fill="none"
            points={historyTemperatures
              .map((temperature, index) => `${28.5 + index * 43},${42 - (temperature - 20) * 3}`)
              .join(' ')}
            stroke="#00a879"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            pointerEvents="none"
          />
          {activeIndex !== null && (
            <line
              className="chart-crosshair"
              x1={activeX}
              x2={activeX}
              y1="13"
              y2="145"
            />
          )}
          {historyTemperatures.map((temperature, index) => (
            <circle
              className={`chart-point${activeIndex === index ? ' chart-point--active' : ''}`}
              cx={28.5 + index * 43}
              cy={42 - (temperature - 20) * 3}
              fill="#00a879"
              key={`${historyDays[index]}-${temperature}`}
              r={activeIndex === index ? 4 : 2.8}
            />
          ))}
        </svg>
        {activeIndex !== null && activeMoisture !== null && (
          <ChartTooltip
            entries={[
              { label: 'Soil Moisture', value: `${activeMoisture}%`, color: '#58c5f3' },
              {
                label: 'Temperature',
                value: `${historyTemperatures[activeIndex]}°C`,
                color: '#00a879',
              },
            ]}
            left={Math.min(78, Math.max(22, (activeX / 320) * 100))}
            title={historyDays[activeIndex]}
          />
        )}
      </div>
      <div className="history-chart__days">
        {historyDays.map((day) => <span key={day}>{day}</span>)}
      </div>
    </div>
  )
}

export { HistoryChart, TrendChart }
