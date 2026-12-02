import type { LucideIcon } from 'lucide-react'

export type MetricCardProps = {
  label: string
  value: string
  status: string
  icon: LucideIcon
  tone: 'soil' | 'temperature' | 'humidity' | 'ph' | 'npk'
  liveLabel: 'LIVE' | 'DEMO'
}

function MetricCard({ label, value, status, icon: Icon, tone, liveLabel }: MetricCardProps) {
  return (
    <article className={`metric-card metric-card--${tone}`}>
      <div className="metric-card__top">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
        </span>
      </div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-card__bottom">
        <span className="metric-status">
          <span />
          {status}
        </span>
        <span className="metric-live">{liveLabel}</span>
      </div>
    </article>
  )
}

export default MetricCard
