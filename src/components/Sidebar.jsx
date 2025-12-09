import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, Search, Ticket, MessageSquare, Settings, Menu, X } from 'lucide-react'
import './Sidebar.css'

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation()

  const menuItems = [
    { path: '/', icon: Home, label: 'Dashboard' },
    { path: '/search', icon: Search, label: 'Search' },
    { path: '/tickets', icon: Ticket, label: 'Tickets' },
    { path: '/slack', icon: MessageSquare, label: 'Slack Threads' },
    { path: '/settings', icon: Settings, label: 'Settings' }
  ]

  return (
    <>
      <button className="sidebar-toggle" onClick={() => setIsOpen(!isOpen)}>
        <Menu size={24} />
      </button>
      
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Home size={22} className="brand-icon" />
            <h2>Ops Companion</h2>
          </div>
          <button className="sidebar-close-mobile" onClick={() => setIsOpen(false)}>
            <X size={20} />
          </button>
        </div>
        
        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
