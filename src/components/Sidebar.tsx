import type { CSSProperties } from 'react'
import {
  BarChart3,
  Bell,
  Cloud,
  Heart,
  HelpCircle,
  Home,
  Leaf,
  Settings,
  Sprout,
  Waves,
} from 'lucide-react'
import forestImage from '../assets/sidebar-forest.png'
import regionImage from '../assets/region-mountains.png'
import tomatoCircuitLogo from '../assets/Tomato Circuit Logo.png'

const navigation = [
  { label: 'Dashboard', icon: Home },
  { label: 'Analytics', icon: BarChart3 },
  { label: 'Soil & Climate', icon: Sprout },
  { label: 'Irrigation', icon: Waves },
  { label: 'Crop Health', icon: Heart },
  { label: 'Weather', icon: Cloud },
  { label: 'Alerts', icon: Bell, badge: '3' },
  { label: 'Reports', icon: Leaf },
  { label: 'Settings', icon: Settings },
  { label: 'Help & Support', icon: HelpCircle },
]

type SidebarProps = {
  activePage: string
  isCollapsed: boolean
  isOpen: boolean
  onNavigate: (page: string) => void
}

function Sidebar({ activePage, isCollapsed, isOpen, onNavigate }: SidebarProps) {
  return (
    <aside
      className={`sidebar${isOpen ? ' sidebar--open' : ''}${isCollapsed ? ' sidebar--collapsed' : ''}`}
      style={{ '--sidebar-image': `url(${forestImage})` } as CSSProperties}
    >
      <a
        aria-label="Smart Tomato Farm dashboard"
        className="brand"
        href="#"
        onClick={() => onNavigate('Dashboard')}
      >
        <img alt="" className="brand-logo" src={tomatoCircuitLogo} />
        <span className="brand-copy">
          <strong>Smart</strong>
          <strong className="brand-accent">Tomato Farm</strong>
          <small>Grow Smart. Harvest Better</small>
        </span>
      </a>

      <nav className="sidebar-nav" aria-label="Main navigation" id="primary-navigation">
        {navigation.map(({ label, icon: Icon, badge }) => (
          <button
            aria-label={label}
            aria-current={activePage === label ? 'page' : undefined}
            className={`nav-link${activePage === label ? ' nav-link--active' : ''}`}
            key={label}
            onClick={() => onNavigate(label)}
            type="button"
          >
            <Icon aria-hidden="true" size={16} strokeWidth={2} />
            <span>{label}</span>
            {badge && <span className="nav-badge">{badge}</span>}
          </button>
        ))}
      </nav>

      <div className="region-card">
        <img src={regionImage} alt="Green mountains in Jammu and Kashmir" />
        <div className="region-card__copy">
          <strong>Jammu &amp; Kashmir</strong>
          <span>Smart Agriculture Initiative</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
