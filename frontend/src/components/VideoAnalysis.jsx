import React, { useRef, useEffect, useState } from 'react';
import { useFaceMeshDetection } from '../hooks/useFaceMeshDetection';
import AlertPanel from './AlertPanel';
import { updateSession } from '../utils/apiClient';

const VideoAnalysis = ({ session, socket, onEndInterview }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [alerts, setAlerts] = useState([]);

  const {
    startDetection,
    stopDetection,
    isLoading,
    error,
    cheatingMetrics
  } = useFaceMeshDetection({
    videoRef,
    canvasRef,
    session,
    socket,
    onCheatingDetected: (alert) => {
      setAlerts(prev => [alert, ...prev.slice(0, 9)]); // Keep last 10 alerts
    }
  });

  const handleStartStop = async () => {
    if (isActive) {
      await stopDetection();
      setIsActive(false);
    } else {
      await startDetection();
      setIsActive(true);
    }
  };

  const handleEndInterview = async () => {
    if (isActive) {
      await stopDetection();
    }
    
    // Update session as completed
    try {
      await updateSession(session.sessionId, {
        status: 'completed',
        endTime: new Date(),
        cheatingScore: cheatingMetrics.totalScore,
        totalCheatingIncidents: cheatingMetrics.totalIncidents
      });
    } catch (error) {
      console.error('Error updating session:', error);
    }
    
    onEndInterview();
  };

  return (
    <div className="video-analysis">
      <header className="analysis-header">
        <div className="session-info">
          <h2>Interview Session</h2>
          <p><strong>Candidate:</strong> {session.candidateName}</p>
          <p><strong>Position:</strong> {session.position}</p>
          <p><strong>Session ID:</strong> {session.sessionId}</p>
        </div>
        <div className="controls">
          <button
            className={`btn ${isActive ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleStartStop}
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : isActive ? 'Stop Monitoring' : 'Start Monitoring'}
          </button>
          <button className="btn btn-secondary" onClick={handleEndInterview}>
            End Interview
          </button>
        </div>
      </header>

      <div className="analysis-main">
        <div className="video-section">
          <div className="video-container">
            <video
              ref={videoRef}
              className="video-element"
              autoPlay
              muted
              playsInline
            />
            <canvas
              ref={canvasRef}
              className="canvas-overlay"
            />
            {isLoading && (
              <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p>Initializing Face Detection...</p>
              </div>
            )}
          </div>
          
          <div className="metrics-display">
            <div className="metric">
              <label>Cheating Score</label>
              <div className={`score ${getScoreClass(cheatingMetrics.totalScore)}`}>
                {cheatingMetrics.totalScore}/100
              </div>
            </div>
            <div className="metric">
              <label>Total Incidents</label>
              <div className="value">{cheatingMetrics.totalIncidents}</div>
            </div>
            <div className="metric">
              <label>Current Gaze</label>
              <div className="gaze-indicator">
                <span>X: {cheatingMetrics.gazeAngle?.x?.toFixed(1) || 0}°</span>
                <span>Y: {cheatingMetrics.gazeAngle?.y?.toFixed(1) || 0}°</span>
              </div>
            </div>
            <div className="metric">
              <label>Head Pose</label>
              <div className="pose-indicator">
                <span>Yaw: {cheatingMetrics.headPose?.yaw?.toFixed(1) || 0}°</span>
                <span>Pitch: {cheatingMetrics.headPose?.pitch?.toFixed(1) || 0}°</span>
              </div>
            </div>
          </div>
        </div>

        <AlertPanel alerts={alerts} />
      </div>

      {error && (
        <div className="error-alert">
          <p>Error: {error}</p>
        </div>
      )}
    </div>
  );
};

const getScoreClass = (score) => {
  if (score < 20) return 'safe';
  if (score < 50) return 'warning';
  return 'danger';
};

export default VideoAnalysis;
