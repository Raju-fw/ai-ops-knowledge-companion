import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, X } from 'lucide-react'
import './MultiSelect.css'

const MultiSelect = ({ 
  options = [], 
  value = [], 
  onChange, 
  placeholder = 'Select options...',
  maxDisplay = 4,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredOptions = options.filter(option =>
    option.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleToggleOption = (option) => {
    const newValue = value.includes(option)
      ? value.filter(v => v !== option)
      : [...value, option]
    onChange(newValue)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange([])
  }

  const renderSelectedItems = () => {
    if (value.length === 0) {
      return <span className="placeholder">{placeholder}</span>
    }

    const displayItems = value.slice(0, maxDisplay)
    const remainingCount = value.length - maxDisplay

    return (
      <div className="selected-items">
        {displayItems.map(item => (
          <span key={item} className="selected-chip">
            {item}
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleToggleOption(item)
              }}
              className="chip-remove"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        {remainingCount > 0 && (
          <span className="remaining-count">+{remainingCount} more</span>
        )}
      </div>
    )
  }

  return (
    <div className={`multi-select ${className}`} ref={dropdownRef}>
      <div 
        className={`multi-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        {renderSelectedItems()}
        <div className="trigger-actions">
          {value.length > 0 && (
            <button onClick={handleClear} className="clear-button">
              <X size={16} />
            </button>
          )}
          <ChevronDown size={16} className={`chevron ${isOpen ? 'rotated' : ''}`} />
        </div>
      </div>

      {isOpen && (
        <div className="multi-select-dropdown">
          <div className="search-container">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search options..."
              className="search-input"
              autoFocus
            />
          </div>
          
          <div className="options-container">
            {filteredOptions.length === 0 ? (
              <div className="no-options">No options found</div>
            ) : (
              filteredOptions.map(option => (
                <div
                  key={option}
                  className={`option ${value.includes(option) ? 'selected' : ''}`}
                  onClick={() => handleToggleOption(option)}
                >
                  <div className="option-checkbox">
                    {value.includes(option) && <div className="checkbox-check" />}
                  </div>
                  <span className="option-text">{option}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default MultiSelect