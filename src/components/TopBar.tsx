import { useState } from 'react'
import { Bell, ChevronDown, Circle, Menu } from 'lucide-react'
import farmerAvatar from '../assets/farmer-avatar.png'

type TopBarProps = {
  isNavigationExpanded: boolean
  onMenuClick: () => void
}

function TopBar({ isNavigationExpanded, onMenuClick }: TopBarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)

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
        <span className="live-pill">
          <span className="live-dot" />
          Live
        </span>
        <span className="last-updated">
          <Circle aria-hidden="true" size={7} fill="currentColor" />
          Last Updated: Apr 26, 2025 • 14:32:18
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
