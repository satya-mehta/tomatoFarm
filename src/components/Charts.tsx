import { historyBars, historyDays, trendSeries } from '../data/mockData'

function TrendChart() {
  return (
    <div className="trend-chart">
      <div className="chart-y-labels" aria-hidden="true">
        <span>100</span>
        <span>75</span>
        <span>50</span>
        <span>25</span>
        <span>0</span>
      </div>
      <svg
        aria-label="24-hour soil moisture, temperature and humidity trend"
        className="trend-chart__svg"
        preserveAspectRatio="none"
        role="img"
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
        {trendSeries.map((series) => (
          <g key={series.color}>
            <polyline
              fill="none"
              points={series.points}
              stroke={series.color}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />
            {series.points.split(' ').map((point) => {
              const [cx, cy] = point.split(',')
              return (
                <circle
                  key={`${series.color}-${point}`}
                  cx={cx}
                  cy={cy}
                  fill={series.color}
                  r="2.4"
                />
              )
            })}
          </g>
        ))}
      </svg>
      <div className="chart-x-labels" aria-hidden="true">
        <span>12AM</span>
        <span>6AM</span>
        <span>12PM</span>
        <span>6PM</span>
        <span>12AM</span>
      </div>
    </div>
  )
}

type HistoryChartProps = {
  range: '7D' | '30D' | '90D'
}

function HistoryChart({ range }: HistoryChartProps) {
  const multiplier = range === '7D' ? 1 : range === '30D' ? 1.08 : 0.94
  const bars = historyBars.map((height) => Math.round(height * multiplier))

  return (
    <div className="history-chart">
      <div className="history-chart__plot">
        <svg
          aria-label={`Historical soil moisture and temperature over ${range}`}
          className="history-chart__svg"
          preserveAspectRatio="none"
          role="img"
          viewBox="0 0 320 150"
        >
          {[30, 70, 110, 145].map((y) => (
            <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#edf2f7" />
          ))}
          {bars.map((height, index) => {
            const x = 16 + index * 43
            return (
              <rect
                key={historyDays[index]}
                x={x}
                y={142 - height}
                width="25"
                height={height}
                rx="5"
                fill="#58c5f3"
              />
            )
          })}
          <polyline
            fill="none"
            points="5,37 48,28 91,34 134,19 177,22 220,13 263,27 315,16"
            stroke="#00a879"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </svg>
      </div>
      <div className="history-chart__days">
        {historyDays.map((day) => <span key={day}>{day}</span>)}
      </div>
    </div>
  )
}

export { HistoryChart, TrendChart }
