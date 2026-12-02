import { useState } from 'react'
import { Bell, ChevronDown, Circle, Menu } from 'lucide-react'
import farmerAvatar from '../assets/farmer-avatar.png'
import type { SensorConnection } from '../hooks/useSensorData'

type TopBarProps = {
  isNavigationExpanded: boolean
  onMenuClick: () => void
  connection: SensorConnection
  lastUpdated: string | null
}

function TopBar({ isNavigationExpanded, onMenuClick, connection, lastUpdated }: TopBarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const statusLabel = {
    connecting: 'Connecting',
    connected: 'Live',
    waiting: 'Waiting',
    offline: 'Demo',
  }[connection]
  const updatedLabel = lastUpdated
    ? `Last sensor reading: ${new Date(lastUpdated).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`
    : connection === 'offline'
      ? 'Sensor API unavailable'
      : 'Waiting for first sensor reading'

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          aria-expanded={isNavigationExpanded}
          aria-label={isNavigationExpanded ? 'Collapse navigation' : 'Expand navigation'}
          aria-controls="primary-navigation"
          className="icon-button menu-button"
          onClick={onMenuClick}
          type="button"
        >
          <Menu size={19} />
        </button>
        <span className={`live-pill live-pill--${connection}`}>
          <span className="live-dot" />
          {statusLabel}
        </span>
        <span className="last-updated">
          <Circle aria-hidden="true" size={7} fill="currentColor" />
          {updatedLabel}
        </span>
      </div>

      <div className="topbar__right">
        <div className="notification-wrap">
          <button
            aria-expanded={notificationsOpen}
            aria-label="Notifications, 3 unread"
            className="icon-button notification-button"
            onClick={() => setNotificationsOpen((open) => !open)}
            type="button"
          >
            <Bell size={17} />
            <span className="notification-count">3</span>
          </button>
          {notificationsOpen && (
            <div className="notification-popover">
              <strong>Recent alerts</strong>
              <span>Early blight risk detected in Field 1.</span>
              <span>Soil moisture is below target in Zone 3.</span>
              <span>High afternoon temperatures expected.</span>
            </div>
          )}
        </div>
        <button className="profile-button" type="button">
          <img src={farmerAvatar} alt="" />
          <span className="profile-copy">
            <strong>Farmer Demo</strong>
            <small>Farm Admin</small>
          </span>
          <ChevronDown aria-hidden="true" size={14} />
        </button>
      </div>
    </header>
  )
}

export default TopBar
