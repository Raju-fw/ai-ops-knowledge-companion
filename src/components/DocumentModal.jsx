import React from 'react'
import { X, ExternalLink } from 'lucide-react'
import './DocumentModal.css'

const DocumentModal = ({ document, onClose }) => {
  if (!document) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{document.title}</h2>
            <div className="modal-meta">
              <span className="space-badge">{document.space}</span>
              <span className="date-text">Updated: {document.lastUpdated}</span>
            </div>
          </div>
          <button className="close-button" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="modal-body">
          {document.tags && document.tags.length > 0 && (
            <div className="tags-section">
              <h4>Tags</h4>
              <div className="tags-container">
                {document.tags.map((tag, idx) => (
                  <span key={idx} className="tag-pill">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="content-section">
            <h4>Content</h4>
            <p>{document.content}</p>
          </div>

          {document.url && document.url !== '#' && (
            <div className="modal-footer">
              <a href={document.url} target="_blank" rel="noopener noreferrer" className="external-link">
                <ExternalLink size={16} />
                View in Confluence
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DocumentModal
