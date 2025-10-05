import React from 'react';

const AlertPanel = ({ alerts }) => {
  const getSeverityColor = (severity) => {
    const colors = {
      low: '#28a745',
      medium: '#ffc107',
      high: '#fd7e14',
      critical: '#dc3545'
    };
    return colors[severity] || '#6c757d';
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="alert-panel">
      <div className="alert-header">
        <h3>Real-time Alerts</h3>
        <div className="alert-count">
          {alerts.length > 0 && (
            <span className="badge">{alerts.length}</span>
          )}
        </div>
      </div>
      
      <div className="alert-list">
        {alerts.length === 0 ? (
          <div className="no-alerts">
            <p>No suspicious activity detected</p>
          </div>
        ) : (
          alerts.map((alert, index) => (
            <div key={index} className="alert-item">
              <div 
                className="alert-severity"
                style={{ backgroundColor: getSeverityColor(alert.severity) }}
              >
                {alert.severity.toUpperCase()}
              </div>
              
              <div className="alert-content">
                <div className="alert-type">
                  {alert.incidentType.replace(/_/g, ' ').toUpperCase()}
                </div>
                <div className="alert-description">
                  {alert.description}
                </div>
                <div className="alert-meta">
                  <span className="alert-time">
                    {formatTime(alert.timestamp)}
                  </span>
                  <span className="alert-confidence">
                    Confidence: {(alert.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {alerts.length > 0 && (
        <div className="alert-summary">
          <div className="summary-item">
            <span className="label">Total Alerts:</span>
            <span className="value">{alerts.length}</span>
          </div>
          <div className="summary-item">
            <span className="label">High Priority:</span>
            <span className="value">
              {alerts.filter(a => a.severity === 'high' || a.severity === 'critical').length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertPanel;
