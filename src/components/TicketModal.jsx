import React, { useState, useEffect } from 'react'
import { X, ExternalLink, Clock, User, AlertCircle, MessageSquare } from 'lucide-react'
import { getTicketDetails } from '../services/freshservice'
import LoadingSpinner from './LoadingSpinner'
import './TicketModal.css'

const TicketModal = ({ ticket, onClose }) => {
  const [ticketDetails, setTicketDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (ticket) {
      fetchTicketDetails()
    }
  }, [ticket])

  const fetchTicketDetails = async () => {
    try {
      setLoading(true)
      setError(null)
      const details = await getTicketDetails(ticket.id)
      setTicketDetails(details)
    } catch (err) {
      console.error('Error fetching ticket details:', err)
      setError(err.message)
      // Use basic ticket data as fallback
      setTicketDetails(ticket)
    } finally {
      setLoading(false)
    }
  }

  if (!ticket) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content ticket-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{ticket.title}</h2>
            <div className="ticket-meta">
              <span className="ticket-id">{ticket.displayId}</span>
              <span className={`status-badge ${ticket.status.toLowerCase()}`}>
                {ticket.status}
              </span>
              <span className={`priority-badge ${ticket.priority.toLowerCase()}`}>
                {ticket.priority}
              </span>
            </div>
          </div>
          <button className="close-button" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <LoadingSpinner message="Loading ticket details..." />
          ) : error ? (
            <div className="error-state">
              <AlertCircle size={48} />
              <h3>Error Loading Details</h3>
              <p>{error}</p>
              <p>Showing basic ticket information instead.</p>
            </div>
          ) : null}

          {ticketDetails && (
            <>
              {/* Ticket Information */}
              <div className="ticket-info-section">
                <h4>Ticket Information</h4>
                <div className="info-grid">
                  <div className="info-item">
                    <label>Type</label>
                    <span>{ticketDetails.type}</span>
                  </div>
                  <div className="info-item">
                    <label>Category</label>
                    <span>{ticketDetails.category || 'Not specified'}</span>
                  </div>
                  <div className="info-item">
                    <label>Subcategory</label>
                    <span>{ticketDetails.subcategory || 'Not specified'}</span>
                  </div>
                  <div className="info-item">
                    <label>Assignee</label>
                    <span>{ticketDetails.assignee}</span>
                  </div>
                  <div className="info-item">
                    <label>Requester</label>
                    <span>{ticketDetails.requester}</span>
                  </div>
                  <div className="info-item">
                    <label>Created</label>
                    <span>{ticketDetails.created}</span>
                  </div>
                  <div className="info-item">
                    <label>Updated</label>
                    <span>{ticketDetails.updated}</span>
                  </div>
                  {ticketDetails.urgency && (
                    <div className="info-item">
                      <label>Urgency</label>
                      <span className={`urgency-badge ${ticketDetails.urgency.toLowerCase()}`}>
                        {ticketDetails.urgency}
                      </span>
                    </div>
                  )}
                  {ticketDetails.impact && (
                    <div className="info-item">
                      <label>Impact</label>
                      <span className={`impact-badge ${ticketDetails.impact.toLowerCase()}`}>
                        {ticketDetails.impact}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="description-section">
                <h4>Description</h4>
                <div className="description-content">
                  {ticketDetails.description || 'No description available'}
                </div>
              </div>

              {/* Tags */}
              {ticketDetails.tags && ticketDetails.tags.length > 0 && (
                <div className="tags-section">
                  <h4>Tags</h4>
                  <div className="tags-container">
                    {ticketDetails.tags.map((tag, idx) => (
                      <span key={idx} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Resolution */}
              {ticketDetails.resolution && (
                <div className="resolution-section">
                  <h4>Resolution</h4>
                  <div className="resolution-content">
                    {ticketDetails.resolution}
                  </div>
                </div>
              )}

              {/* Attachments */}
              {ticketDetails.attachments && ticketDetails.attachments.length > 0 && (
                <div className="attachments-section">
                  <h4>Attachments</h4>
                  <div className="attachments-list">
                    {ticketDetails.attachments.map((attachment, idx) => (
                      <div key={idx} className="attachment-item">
                        <div className="attachment-info">
                          <span className="attachment-name">{attachment.name}</span>
                          <span className="attachment-size">{formatFileSize(attachment.size)}</span>
                        </div>
                        <a 
                          href={attachment.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="attachment-download"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timeline */}
              {ticketDetails.timeline && ticketDetails.timeline.length > 0 && (
                <div className="timeline-section">
                  <h4>
                    <MessageSquare size={16} />
                    Conversations & Activity
                  </h4>
                  <div className="timeline">
                    {ticketDetails.timeline.map((entry, idx) => (
                      <div key={idx} className="timeline-entry">
                        <div className="timeline-marker"></div>
                        <div className="timeline-content">
                          <div className="timeline-header">
                            <span className="timeline-user">
                              <User size={14} />
                              {entry.user}
                            </span>
                            <span className="timeline-time">
                              <Clock size={14} />
                              {entry.time}
                            </span>
                            {entry.private && (
                              <span className="private-badge">Private</span>
                            )}
                          </div>
                          <div className="timeline-action">
                            {entry.action}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          <a 
            href={`https://${getFreshserviceConfig().domain}/helpdesk/tickets/${ticket.id}`}
            target="_blank" 
            rel="noopener noreferrer" 
            className="external-link"
          >
            <ExternalLink size={16} />
            View in Lighthouse Freshservice
          </a>
        </div>
      </div>
    </div>
  )
}

// Helper function to get config (should be imported from service)
const getFreshserviceConfig = () => {
  const savedConfig = localStorage.getItem('freshserviceConfig')
  if (savedConfig) {
    return JSON.parse(savedConfig)
  }
  return { domain: 'lighthouse.freshservice.com' }
}

// Helper function to format file size
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export default TicketModal