import React, { useState, useEffect } from 'react';
import { getCheatingIncidents, getCheatingAnalytics } from '../utils/apiClient';

const Dashboard = ({ session, onBackToSetup }) => {
  const [incidents, setIncidents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [session.sessionId]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [incidentsResponse, analyticsResponse] = await Promise.all([
        getCheatingIncidents(session.sessionId),
        getCheatingAnalytics(session.sessionId)
      ]);

      setIncidents(incidentsResponse.data);
      setAnalytics(analyticsResponse.data);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading interview analysis...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="session-summary">
          <h1>Interview Analysis Report</h1>
          <div className="session-details">
            <p><strong>Candidate:</strong> {session.candidateName}</p>
            <p><strong>Position:</strong> {session.position}</p>
            <p><strong>Duration:</strong> {calculateDuration(session.startTime, session.endTime)}</p>
            <p><strong>Session ID:</strong> {session.sessionId}</p>
          </div>
        </div>
        
        <div className="overall-score">
          <div className={`score-display ${getScoreClass(session.cheatingScore)}`}>
            <div className="score-number">{session.cheatingScore}</div>
            <div className="score-label">Cheating Score</div>
          </div>
          <div className="score-interpretation">
            {getScoreInterpretation(session.cheatingScore)}
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="analytics-section">
          <h2>Incident Analysis</h2>
          
          {analytics && analytics.analytics.length > 0 ? (
            <div className="analytics-grid">
              {analytics.analytics.map((item, index) => (
                <div key={index} className="analytics-card">
                  <h3>{item._id.replace(/_/g, ' ').toUpperCase()}</h3>
                  <div className="analytics-stats">
                    <div className="stat">
                      <label>Total Incidents</label>
                      <span>{item.totalCount}</span>
                    </div>
                    <div className="stat">
                      <label>Last Detected</label>
                      <span>{formatDateTime(item.lastIncident)}</span>
                    </div>
                  </div>
                  
                  <div className="severity-breakdown">
                    {item.severityBreakdown.map((severity, idx) => (
                      <div key={idx} className={`severity-item ${severity.severity}`}>
                        <span className="severity-label">{severity.severity}</span>
                        <span className="severity-count">{severity.count}</span>
                        <span className="severity-confidence">
                          {(severity.avgConfidence * 100).toFixed(0)}% confidence
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-incidents">
              <h3>✅ No Suspicious Activity Detected</h3>
              <p>The candidate showed no signs of cheating during the interview.</p>
            </div>
          )}
        </div>

        <div className="incidents-timeline">
          <h2>Incident Timeline</h2>
          
          {incidents.length > 0 ? (
            <div className="timeline">
              {incidents.map((incident, index) => (
                <div key={index} className="timeline-item">
                  <div className={`timeline-marker ${incident.severity}`}></div>
                  <div className="timeline-content">
                    <div className="incident-header">
                      <span className="incident-type">
                        {incident.incidentType.replace(/_/g, ' ').toUpperCase()}
                      </span>
                      <span className="incident-time">
                        {formatDateTime(incident.timestamp)}
                      </span>
                    </div>
                    <div className="incident-description">
                      {incident.description}
                    </div>
                    <div className="incident-meta">
                      <span className={`severity-badge ${incident.severity}`}>
                        {incident.severity}
                      </span>
                      <span className="confidence">
                        {(incident.confidence * 100).toFixed(0)}% confidence
                      </span>
                      {incident.duration > 0 && (
                        <span className="duration">
                          {incident.duration.toFixed(1)}s duration
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-timeline">
              <p>No incidents to display</p>
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-actions">
        <button className="btn btn-secondary" onClick={onBackToSetup}>
          New Interview
        </button>
        <button className="btn btn-primary" onClick={() => window.print()}>
          Print Report
        </button>
      </div>
    </div>
  );
};

// Helper functions
const calculateDuration = (startTime, endTime) => {
  if (!endTime) return 'Ongoing';
  
  const duration = new Date(endTime) - new Date(startTime);
  const minutes = Math.floor(duration / 60000);
  const seconds = Math.floor((duration % 60000) / 1000);
  
  return `${minutes}m ${seconds}s`;
};

const getScoreClass = (score) => {
  if (score < 20) return 'safe';
  if (score < 50) return 'warning';
  return 'danger';
};

const getScoreInterpretation = (score) => {
  if (score < 10) return 'Excellent - No suspicious activity';
  if (score < 20) return 'Good - Minimal concerns';
  if (score < 35) return 'Moderate - Some suspicious behavior';
  if (score < 60) return 'High - Multiple concerning incidents';
  return 'Critical - Significant cheating indicators';
};

const formatDateTime = (timestamp) => {
  return new Date(timestamp).toLocaleString();
};

export default Dashboard;
