import React from 'react';

const ErrorHandler = ({ error, onClose }) => {
  return (
    <div className="error-modal-overlay">
      <div className="error-modal">
        <div className="error-header">
          <h3>Error</h3>
          <button className="close-btn" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="error-content">
          <p>{error}</p>
        </div>
        <div className="error-footer">
          <button className="btn btn-primary" onClick={onClose}>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorHandler;
