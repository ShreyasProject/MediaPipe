import React, { useState, useEffect } from 'react';
import { getAnalysisStats } from '../utils/apiClient';

const AnalysisPanel = ({ detections, sessionId, isActive }) => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (sessionId) {
      const fetchStats = async () => {
        try {
          const data = await getAnalysisStats(sessionId);
          setStats(data);
        } catch (error) {
          console.error('Failed to fetch stats:', error);
        }
      };

      const interval = setInterval(fetchStats, 5000); // Update every 5 seconds
      fetchStats();

      return () => clearInterval(interval);
    }
  }, [sessionId]);

  return (
    <div className="analysis-panel">
      <div className="analysis-header">
        <h3>Real-time Analysis</h3>
        <div className="session-info">
          <span className="session-id">Session: {sessionId}</span>
        </div>
      </div>

      <div className="analysis-content">
        <div className="current-detections">
          <h4>Current Detections</h4>
          {detections.length > 0 ? (
            <div className="detection-list">
              {detections.map((detection, index) => (
                <div key={index} className="detection-item">
                  <div className="detection-info">
                    <span className="detection-label">
                      {detection.categories[0].categoryName}
                    </span>
                    <span className="detection-confidence">
                      {(detection.categories[0].score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="detection-bbox">
                    <small>
                      ({Math.round(detection.boundingBox.originX)}, {Math.round(detection.boundingBox.originY)}) 
                      {Math.round(detection.boundingBox.width)}×{Math.round(detection.boundingBox.height)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-detections">
              {isActive ? 'No objects detected' : 'Start webcam to begin analysis'}
            </p>
          )}
        </div>

        {stats && (
          <div className="analysis-stats">
            <h4>Session Statistics</h4>
            <div className="stats-grid">
              {stats.map((stat, index) => (
                <div key={index} className="stat-item">
                  <div className="stat-label">{stat._id}</div>
                  <div className="stat-value">{stat.count}</div>
                  <div className="stat-confidence">
                    Avg: {(stat.avgConfidence * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisPanel;
