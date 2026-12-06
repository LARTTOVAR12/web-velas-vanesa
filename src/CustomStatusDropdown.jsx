import React, { useState, useRef, useEffect } from 'react';
import './index.css';

const CustomStatusDropdown = ({ value, options, onChange, direction = 'down' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="custom-dropdown-container" ref={dropdownRef}>
      <button
        type="button"
        className="status-select"
        data-estado={value}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {value}
      </button>

      {isOpen && (
        <div
          role="listbox"
          className={`custom-dropdown-menu ${direction === 'up' ? 'direction-up' : 'direction-down'}`}
        >
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={value === option}
              key={option}
              className={`custom-dropdown-item ${value === option ? 'selected' : ''}`}
              data-estado={option}
              style={{ border: 'none', width: '100%', textAlign: 'left', fontFamily: 'inherit' }}
              onClick={() => {
                setIsOpen(false);
                if (option !== value) {
                  onChange(option);
                }
              }}
            >
              <span className="dropdown-indicator"></span>
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomStatusDropdown;
