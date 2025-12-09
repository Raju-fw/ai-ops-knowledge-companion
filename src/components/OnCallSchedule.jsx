import React, { useState, useEffect } from 'react'
import { Phone, Mail, Clock, Users, AlertTriangle, Calendar } from 'lucide-react'
import { getOnCallSchedule } from '../services/freshservice'
import LoadingSpinner from './LoadingSpinner'
import Card from './Card'
import './OnCallSchedule.css'

const OnCallSchedule = ({ teamName = 'Platform' }) => {
  const [schedule, setSchedule] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchOnCallSchedule()
  }, [teamName])

  const fetchOnCallSchedule = async () => {
    try {
      setLoading(true)
      setError(null)
      const scheduleData = await getOnCallSchedule(teamName)
      setSchedule(scheduleData)
    } catch (err) {
      console.error('Error fetching on-call schedule:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Card className="ocs-container">
        <LoadingSpinner message="Loading on-call schedule..." />
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="ocs-container">
        <div className="error-state">
          <AlertTriangle size={48} />
          <h3>Error Loading Schedule</h3>
          <p>{error}</p>
          <button onClick={fetchOnCallSchedule} className="retry-button">
            Try Again
          </button>
        </div>
      </Card>
    )
  }

  if (!schedule) {
    return (
      <Card className="ocs-container">
        <div className="empty-state">
          <Calendar size={48} />
          <h3>No Schedule Found</h3>
          <p>No on-call schedule found for {teamName} team.</p>
        </div>
      </Card>
    )
  }

  if (schedule.error) {
    return (
      <Card className="ocs-container">
        <div className="empty-state">
          <AlertTriangle size={48} />
          <h3>⚠️ No on-call schedule available</h3>
          <p>{schedule.error}</p>
          <button onClick={fetchOnCallSchedule} className="retry-button">
            Try Again
          </button>
        </div>
      </Card>
    )
  }

  return (
    <div className="ocs-container">
      <Card className="ocs-header">
        <div className="ocs-title">
          <Users size={24} />
          <div>
            <h2>{schedule.name}</h2>
            <p>{schedule.description}</p>
          </div>
        </div>
      </Card>

      <div className="ocs-grid">
        {/* Current On-Call */}
        {schedule.currentOnCall ? (
          <Card className="ocs-card current-oncall">
            <div className="ocs-card-header">
              <div className="status-indicator current"></div>
              <h3>On Duty Now</h3>
            </div>
            <div className="engineer-info">
              <div className="engineer-name">{schedule.currentOnCall.name}</div>
              <div className="engineer-level">{schedule.currentOnCall.level}</div>
              {schedule.currentOnCall.dutyStart && (
                <div className="duty-time">
                  <Clock size={16} />
                  <span>Since {formatDate(schedule.currentOnCall.dutyStart)}</span>
                </div>
              )}
              <div className="contact-info">
                <div className="contact-item">
                  <Mail size={16} />
                  <a href={`mailto:${schedule.currentOnCall.email}`}>
                    {schedule.currentOnCall.email}
                  </a>
                </div>
                <div className="contact-item">
                  <Phone size={16} />
                  <a href={`tel:${schedule.currentOnCall.phone}`}>
                    {schedule.currentOnCall.phone}
                  </a>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="ocs-card no-oncall">
            <div className="ocs-card-header">
              <div className="status-indicator normal"></div>
              <h3>No Current On-Call</h3>
            </div>
            <div className="status-info">
              <div className="status-text">No engineer currently on duty</div>
            </div>
          </Card>
        )}

        {/* Next On-Call */}
        <Card className="ocs-card next-oncall">
          <div className="ocs-card-header">
            <div className="status-indicator next"></div>
            <h3>Next On-Call</h3>
          </div>
          <div className="engineer-info">
            <div className="engineer-name">{schedule.nextOnCall.name}</div>
            <div className="engineer-level">Primary</div>
            <div className="next-rotation">
              <Clock size={16} />
              <span>Starts {formatDate(schedule.nextOnCall.startsAt)}</span>
            </div>
            <div className="contact-info">
              <div className="contact-item">
                <Mail size={16} />
                <a href={`mailto:${schedule.nextOnCall.email}`}>
                  {schedule.nextOnCall.email}
                </a>
              </div>
              <div className="contact-item">
                <Phone size={16} />
                <a href={`tel:${schedule.nextOnCall.phone}`}>
                  {schedule.nextOnCall.phone}
                </a>
              </div>
            </div>
          </div>
        </Card>

        {/* Escalation Policy */}
        <Card className="ocs-card escalation-policy">
          <div className="ocs-card-header">
            <AlertTriangle size={20} />
            <h3>Escalation Policy</h3>
          </div>
          <div className="escalation-levels">
            {Object.entries(schedule.escalationPolicy).map(([level, description], idx) => (
              <div key={level} className="escalation-level">
                <div className="level-number">{idx + 1}</div>
                <div className="level-description">{description}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Active Override */}
        {schedule.activeOverride ? (
          <Card className="ocs-card override-card">
            <div className="ocs-card-header">
              <div className="status-indicator override"></div>
              <h3>Active Override</h3>
            </div>
            <div className="override-info">
              <div className="override-reason">{schedule.activeOverride.reason}</div>
              <div className="override-engineer">{schedule.activeOverride.engineer}</div>
              <div className="override-duration">
                Until {formatDate(schedule.activeOverride.endsAt)}
              </div>
            </div>
          </Card>
        ) : (
          <Card className="ocs-card no-override">
            <div className="ocs-card-header">
              <div className="status-indicator normal"></div>
              <h3>Schedule Status</h3>
            </div>
            <div className="status-info">
              <div className="status-text">Normal rotation active</div>
              <div className="timezone-info">Timezone: {schedule.timezone}</div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

// Helper function to format dates
const formatDate = (dateString) => {
  if (!dateString) return 'Unknown'
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'tomorrow'
  if (diffDays > 1 && diffDays <= 7) return `in ${diffDays} days`
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default OnCallSchedule