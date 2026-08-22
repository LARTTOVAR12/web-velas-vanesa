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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="custom-dropdown-container" ref={dropdownRef}>
      <button 
        type="button"
        className="status-select" 
        data-estado={value} 
        onClick={() => setIsOpen(!isOpen)}
      >
        {value}
      </button>
      
      {isOpen && (
        <div className={`custom-dropdown-menu ${direction === 'up' ? 'direction-up' : 'direction-down'}`}>
          {options.map((option) => (
            <div 
              key={option} 
              className={`custom-dropdown-item ${value === option ? 'selected' : ''}`}
              data-estado={option}
              onClick={() => {
                onChange(option);
                setIsOpen(false);
              }}
            >
              <span className="dropdown-indicator"></span>
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomStatusDropdown;
