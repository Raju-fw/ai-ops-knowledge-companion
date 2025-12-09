import React, { useState, useEffect } from 'react'
import { X, ExternalLink, User as UserIcon, Loader } from 'lucide-react'
import { getThreadReplies, getUserInfo } from '../services/slack'
import './SlackThreadModal.css'

const SlackThreadModal = ({ thread, onClose }) => {
  const [replies, setReplies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [userCache, setUserCache] = useState({})

  useEffect(() => {
    loadThread()
  }, [thread])

  const loadThread = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const result = await getThreadReplies(thread.channelId, thread.threadTs || thread.id)
      setReplies(result.messages || [])
      
      // Load user info for all unique users
      const uniqueUsers = [...new Set(result.messages.map(m => m.user))]
      const userPromises = uniqueUsers.map(userId => getUserInfo(userId))
      const users = await Promise.all(userPromises)
      
      const cache = {}
      users.forEach(user => {
        cache[user.id] = user
      })
      setUserCache(cache)
    } catch (err) {
      console.error('Error loading thread:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (ts) => {
    if (!ts) return ''
    const timestamp = parseFloat(ts) * 1000
    const date = new Date(timestamp)
    return date.toLocaleString()
  }

  const getUserDisplay = (userId) => {
    const user = userCache[userId]
    if (!user) return { name: userId, avatar: null }
    return {
      name: user.real_name || user.name,
      avatar: user.avatar
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="slack-thread-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <h2>Thread in #{thread.channel}</h2>
            {thread.permalink && (
              <a
                href={thread.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="open-slack-link"
              >
                <ExternalLink size={16} />
                Open in Slack
              </a>
            )}
          </div>
          <button className="close-button" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="modal-content">
          {loading && (
            <div className="loading-state">
              <Loader size={32} className="spinning" />
              <p>Loading thread...</p>
            </div>
          )}

          {error && (
            <div className="error-state">
              <p>Failed to load thread: {error}</p>
            </div>
          )}

          {!loading && !error && replies.length === 0 && (
            <div className="empty-state">
              <p>No messages in this thread</p>
            </div>
          )}

          {!loading && !error && replies.length > 0 && (
            <div className="thread-messages">
              {replies.map((message, index) => {
                const userDisplay = getUserDisplay(message.user)
                const isFirstMessage = index === 0

                return (
                  <div
                    key={message.id}
                    className={`thread-message ${isFirstMessage ? 'first-message' : ''}`}
                  >
                    <div className="message-avatar">
                      {userDisplay.avatar ? (
                        <img src={userDisplay.avatar} alt={userDisplay.name} />
                      ) : (
                        <div className="avatar-placeholder">
                          <UserIcon size={20} />
                        </div>
                      )}
                    </div>

                    <div className="message-content">
                      <div className="message-header">
                        <span className="message-author">{userDisplay.name}</span>
                        <span className="message-timestamp">{formatTime(message.timestamp)}</span>
                      </div>

                      <div className="message-text">
                        {message.text}
                      </div>

                      {message.reactions && message.reactions.length > 0 && (
                        <div className="message-reactions">
                          {message.reactions.map((reaction, idx) => (
                            <span key={idx} className="reaction">
                              :{reaction.name}: {reaction.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div className="thread-info">
            {replies.length} {replies.length === 1 ? 'message' : 'messages'} in thread
          </div>
          <button className="close-footer-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default SlackThreadModal
