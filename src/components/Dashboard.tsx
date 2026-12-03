import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  CircleHelp,
  CloudSun,
  Cloud,
  Droplets,
  ExternalLink,
  FlaskConical,
  Leaf,
  Sun,
  Play,
  Printer,
  Sprout,
  ThermometerSun,
  Timer,
  X,
} from 'lucide-react'
import MetricCard from './MetricCard'
import { HistoryChart, TrendChart } from './Charts'
import IrrigationIllustration from './IrrigationIllustration'
import tomatoesImage from '../assets/tomatoes-vine.png'
import aerialImage from '../assets/field-aerial.png'
import leafImage from '../assets/leaf-health.png'
import {
  alerts as initialAlerts,
  historicalSummary,
  mockSensorHistory,
  quickInsights,
} from '../data/mockData'
import type { SensorReading, AlertItem } from '../data/mockData'
import type { SensorConnection } from '../hooks/useSensorData'
import { fetchIrrigationTestState, setIrrigationTestRunning } from '../api/sensorApi'
import './Dashboard.css'

function exportTelemetry(format: 'csv' | 'json', readings: SensorReading[]) {
  const contents =
    format === 'json'
      ? JSON.stringify(readings, null, 2)
      : [
          'timestamp,deviceId,soilMoisture,temperature,humidity,soilPH,nitrogen,phosphorus,potassium,rainProbability',
          ...readings.map((reading) =>
            [
              reading.timestamp,
              reading.deviceId,
              reading.soilMoisture,
              reading.temperature,
              reading.humidity,
              reading.soilPH,
              reading.nitrogen,
              reading.phosphorus,
              reading.potassium,
              reading.rainProbability,
            ].join(','),
          ),
        ].join('\n')
  const blob = new Blob([contents], {
    type: format === 'json' ? 'application/json' : 'text/csv',
  })
  const downloadUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = downloadUrl
  link.download = `tomato-farm-telemetry.${format}`
  link.click()
  URL.revokeObjectURL(downloadUrl)
}

type DashboardProps = {
  readings: SensorReading[]
  connection: SensorConnection
  errorMessage: string | null
  lastUpdated: string | null
}

function Dashboard({ readings, connection, errorMessage, lastUpdated }: DashboardProps) {
  const [activeAlerts, setActiveAlerts] = useState<AlertItem[]>(initialAlerts)
  const [alertListOpen, setAlertListOpen] = useState(false)
  const [autoMode, setAutoMode] = useState(true)
  const [irrigationRunning, setIrrigationRunning] = useState(false)
  const [irrigationPending, setIrrigationPending] = useState(false)
  const [irrigationError, setIrrigationError] = useState<string | null>(null)
  const irrigationRevision = useRef(0)
  const [historyRange, setHistoryRange] = useState<'7D' | '30D' | '90D'>('7D')
  const [trendRange, setTrendRange] = useState('24 Hours')
  const latestReading = readings.at(-1) ?? mockSensorHistory[mockSensorHistory.length - 1]
  const liveLabel = connection === 'connected' ? 'LIVE' : 'DEMO'
  const trendRangeHours = trendRange === '24 Hours' ? 24 : trendRange === '12 Hours' ? 12 : 6
  const trendEnd = Date.parse(lastUpdated ?? latestReading.timestamp)
  const trendReadings = readings.filter(
    ({ timestamp }) => trendEnd - Date.parse(timestamp) <= trendRangeHours * 60 * 60 * 1000,
  )
  const connectionLabel = {
    connecting: 'Connecting',
    connected: 'ESP8266 Connected',
    waiting: 'Waiting for ESP8266',
    offline: 'Demo data',
  }[connection]
  useEffect(() => {
    const controller = new AbortController()
    const revision = irrigationRevision.current
    let active = true
    void fetchIrrigationTestState(controller.signal)
      .then((running) => {
        if (active && irrigationRevision.current === revision) setIrrigationRunning(running)
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return
        setIrrigationError(error instanceof Error ? error.message : 'Unable to reach irrigation API.')
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [])
  const toggleIrrigationTest = async () => {
    const requestedState = !irrigationRunning
    irrigationRevision.current += 1
    setIrrigationPending(true)
    setIrrigationError(null)
    try {
      setIrrigationRunning(await setIrrigationTestRunning(requestedState))
    } catch (error) {
      setIrrigationError(error instanceof Error ? error.message : 'Unable to update irrigation test.')
    } finally {
      setIrrigationPending(false)
    }
  }
  const metricCards = [
    { label: 'SOIL MOISTURE', value: `${latestReading.soilMoisture}%`, status: 'Optimal', icon: Sprout, tone: 'soil' as const },
    { label: 'TEMPERATURE', value: `${latestReading.temperature}°C`, status: 'Normal', icon: ThermometerSun, tone: 'temperature' as const },
    { label: 'HUMIDITY', value: `${latestReading.humidity}%`, status: 'Good', icon: Droplets, tone: 'humidity' as const },
    { label: 'SOIL PH', value: latestReading.soilPH.toFixed(1), status: 'Ideal', icon: FlaskConical, tone: 'ph' as const },
    { label: 'N-P-K', value: `${latestReading.nitrogen}-${latestReading.phosphorus}-${latestReading.potassium}`, status: 'Balanced', icon: Leaf, tone: 'npk' as const },
  ]
  const overviewReadings = [
    { label: 'Soil Moisture', value: `${latestReading.soilMoisture}%`, icon: Leaf, color: '#16a34a' },
    { label: 'Temperature', value: `${latestReading.temperature}°C`, icon: ThermometerSun, color: '#f59e0b' },
    { label: 'Humidity', value: `${latestReading.humidity}%`, icon: Droplets, color: '#2563eb' },
    { label: 'pH', value: latestReading.soilPH.toFixed(1), icon: FlaskConical, color: '#9333ea' },
    { label: 'NPK', value: `${latestReading.nitrogen}-${latestReading.phosphorus}-${latestReading.potassium}`, icon: FlaskConical, color: '#0f766e' },
    { label: 'Rain Prob.', value: `${latestReading.rainProbability}%`, icon: Cloud, color: '#0ea5e9' },
  ]

  return (
    <div className="dashboard">
      <section className="welcome-row">
        <div>
          <h1>Welcome, Farmer!</h1>
          <p>
            Here&apos;s what&apos;s happening in your <strong>tomato farm</strong> today.
          </p>
        </div>
        <div className="weather-card">
          <CloudSun aria-hidden="true" size={25} />
          <div className="weather-current">
            <strong>18°C</strong>
            <span>Partly Cloudy</span>
          </div>
          <div className="weather-forecast">
            <span><b>TUE</b><Cloud aria-hidden="true" size={12} /><small>16°/24°</small></span>
            <span><b>WED</b><Sun aria-hidden="true" size={12} /><small>15°/23°</small></span>
            <span><b>THU</b><CloudSun aria-hidden="true" size={12} /><small>14°/22°</small></span>
          </div>
        </div>
      </section>

      <section aria-label="Current sensor metrics" className="metrics-grid">
        {metricCards.map((metric) => (
          <MetricCard key={metric.label} {...metric} liveLabel={liveLabel} />
        ))}
      </section>

      <section aria-label="Live farm monitoring" className="dashboard-grid dashboard-grid--overview">
        <article className="panel field-overview">
          <div className="panel-heading">
            <h2>Real-Time Field Overview</h2>
            <span
              className={`small-live small-live--${connection}`}
              title={errorMessage ?? undefined}
            >
              <span />{connectionLabel}
            </span>
          </div>
          <div className="camera-frame">
            <img src={tomatoesImage} alt="Ripening tomatoes growing on a healthy vine" />
            <span className="camera-label">CAM_04 · Tomato Room #12</span>
          </div>
          <div className="sensor-list">
            {overviewReadings.map(({ label, value, icon: Icon, color }) => (
              <div className="sensor-row" key={label}>
                <Icon aria-hidden="true" color={color} size={16} strokeWidth={1.9} />
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel trends-panel">
          <div className="panel-heading panel-heading--wrap">
            <div>
              <h2>Sensor Trends (Last {trendRange})</h2>
              <div className="chart-legend">
                <span><i className="legend-dot legend-dot--green" />Soil Moisture</span>
                <span><i className="legend-dot legend-dot--red" />Temperature</span>
                <span><i className="legend-dot legend-dot--blue" />Humidity</span>
              </div>
            </div>
            <label className="select-wrap">
              <span className="visually-hidden">Trend time range</span>
              <select value={trendRange} onChange={(event) => setTrendRange(event.target.value)}>
                <option>24 Hours</option>
                <option>12 Hours</option>
                <option>6 Hours</option>
              </select>
              <ChevronDown aria-hidden="true" size={12} />
            </label>
          </div>
          <TrendChart
            range={trendRange}
            readings={trendReadings.length ? trendReadings : [latestReading]}
          />
        </article>

        <article className="panel alerts-panel">
          <div className="panel-heading">
            <h2 className="alerts-title">
              <span className="alert-symbol">!</span>
              Alerts
            </h2>
            <button className="text-button" type="button" onClick={() => setAlertListOpen(true)}>
              View All <ExternalLink size={12} />
            </button>
          </div>
          <div className="alert-list">
            {activeAlerts.map((alert) => (
              <div className={`alert-item alert-item--${alert.tone}`} key={alert.id}>
                <img src={alert.image} alt="" />
                <div>
                  <strong>{alert.title}</strong>
                  <p>{alert.description}</p>
                  <small>{alert.time}</small>
                </div>
              </div>
            ))}
            {activeAlerts.length === 0 && (
              <div className="alerts-empty">
                <Check size={18} />
                <span>All caught up. No active alerts.</span>
              </div>
            )}
          </div>
          <button
            className="acknowledge-button"
            disabled={activeAlerts.length === 0}
            onClick={() => setActiveAlerts([])}
            type="button"
          >
            Acknowledge All Alerts
          </button>
        </article>
      </section>

      <section aria-label="Field tools and analytics" className="dashboard-grid dashboard-grid--operations">
        <article className="panel map-panel">
          <div className="panel-heading">
            <h2>Field Map</h2>
            <button className="field-select" type="button">
              Field 1 <ChevronDown size={12} />
            </button>
          </div>
          <div className="field-map">
            <img src={aerialImage} alt="Aerial view of cultivated farm fields" />
            <span className="map-marker"><Sprout size={16} /></span>
            <span className="map-zone">Zone 1-A</span>
            <div className="map-zoom">
              <button aria-label="Zoom in" type="button">+</button>
              <button aria-label="Zoom out" type="button">−</button>
            </div>
          </div>
          <div className="map-legend">
            <span><i className="legend-dot legend-dot--green" />Healthy</span>
            <span><i className="legend-dot legend-dot--amber" />Needs Attention</span>
            <span><i className="legend-dot legend-dot--red" />Critical</span>
          </div>
        </article>

        <article className="panel irrigation-panel">
          <div className="panel-heading irrigation-heading">
            <h2>Irrigation Control</h2>
            <IrrigationIllustration />
          </div>
          <div className="irrigation-mode">
            <span>Auto Mode</span>
            <button
              aria-checked={autoMode}
              aria-label="Automatic irrigation mode"
              className={`switch${autoMode ? ' switch--on' : ''}`}
              onClick={() => setAutoMode((enabled) => !enabled)}
              role="switch"
              type="button"
            >
              <span />
            </button>
          </div>
          <div className="next-irrigation">
            <span className="timer-icon"><Timer size={17} /></span>
            <span><small>Next Irrigation</small><strong>in 2h 15m</strong></span>
          </div>
          <button
            className={`run-button${irrigationRunning ? ' run-button--active' : ''}`}
            disabled={irrigationPending}
            onClick={() => void toggleIrrigationTest()}
            type="button"
          >
            {irrigationRunning ? <X size={14} /> : <Play size={14} fill="currentColor" />}
            {irrigationPending ? 'Sending…' : irrigationRunning ? 'Stop Run' : 'Run Now'}
          </button>
          <div aria-live="polite" className="irrigation-feedback">
            {irrigationError ?? (irrigationRunning ? 'LED test requested' : 'LED test stopped')}
          </div>
          <div className="water-used"><span>Water Used Today</span><strong>42 L</strong></div>
        </article>

        <article className="panel historical-panel">
          <div className="panel-heading panel-heading--wrap">
            <h2>Historical Analytics</h2>
            <div className="range-tabs" aria-label="Historical time range">
              {(['7D', '30D', '90D'] as const).map((range) => (
                <button
                  aria-pressed={historyRange === range}
                  className={historyRange === range ? 'is-selected' : ''}
                  key={range}
                  onClick={() => setHistoryRange(range)}
                  type="button"
                >
                  {range}
                </button>
              ))}
            </div>
          </div>
          <div className="chart-legend chart-legend--history">
            <span><i className="legend-dot legend-dot--blue" />Soil Moisture</span>
            <span><i className="legend-dot legend-dot--green" />Temp (°C)</span>
          </div>
          <HistoryChart range={historyRange} />
          <div className="chart-summary">
            <span>Avg. Moisture: <strong>{historicalSummary.averageMoisture}</strong></span>
            <span>Watering Efficiency: <strong>{historicalSummary.wateringEfficiency}</strong></span>
          </div>
        </article>
      </section>

      <section aria-label="Crop health and reports" className="dashboard-grid dashboard-grid--insights">
        <article className="panel health-panel">
          <div className="panel-heading">
            <h2>Crop Health Analysis</h2>
            <span className="small-live"><span />Active</span>
          </div>
          <div className="health-score">
            <div className="health-ring"><strong>92%</strong></div>
            <div><small>Overall Health</small><strong className="health-good">Excellent</strong><span>↑ +2% <i>vs last week</i></span></div>
          </div>
          <div className="health-note">
            <img src={leafImage} alt="" />
            <div><strong>No Disease Detected</strong><small>Keep monitoring your crops regularly.</small></div>
          </div>
        </article>

        <article className="panel export-panel">
          <div className="panel-heading"><h2>Data Export</h2></div>
          <p>Export telemetry readings, climate logs, and diagnosis summaries for external reporting.</p>
          <div className="export-actions">
            <button className="export-action export-action--csv" onClick={() => exportTelemetry('csv', readings)} type="button">
              <ArrowDownToLine size={17} />
              <span>Export<br />CSV</span>
            </button>
            <button className="export-action export-action--json" onClick={() => exportTelemetry('json', readings)} type="button">
              <CircleHelp size={17} />
              <span>Export<br />JSON</span>
            </button>
            <button className="export-action export-action--print" onClick={() => window.print()} type="button">
              <Printer size={17} />
              <span>Print<br />Report</span>
            </button>
          </div>
        </article>

        <article className="panel insights-panel">
          <div className="panel-heading"><h2>Quick Insights</h2></div>
          <ul>
            {quickInsights.map((insight) => (
              <li key={insight}><Check size={13} /><span>{insight}</span></li>
            ))}
          </ul>
          <div className="insights-footer">Smart AI Engine</div>
        </article>
      </section>
      {alertListOpen && (
        <div className="dialog-backdrop">
          <section aria-labelledby="all-alerts-title" aria-modal="true" className="alert-dialog" role="dialog">
            <div className="alert-dialog__heading">
              <div>
                <h2 id="all-alerts-title">All farm alerts</h2>
                <p>Current and acknowledged alerts for your farm.</p>
              </div>
              <button
                aria-label="Close alerts"
                className="icon-button"
                onClick={() => setAlertListOpen(false)}
                type="button"
              >
                <X size={17} />
              </button>
            </div>
            <div className="alert-dialog__list">
              {initialAlerts.map((alert) => (
                <div className={`alert-item alert-item--${alert.tone}`} key={alert.id}>
                  <img src={alert.image} alt="" />
                  <div>
                    <strong>{alert.title}</strong>
                    <p>{alert.description}</p>
                    <small>{alert.time}</small>
                  </div>
                  <span className="alert-state">
                    {activeAlerts.some(({ id }) => id === alert.id) ? 'Active' : 'Acknowledged'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      <p className="dashboard-footnote">Demo dashboard · Sensor values are sample data</p>
    </div>
  )
}

export default Dashboard
