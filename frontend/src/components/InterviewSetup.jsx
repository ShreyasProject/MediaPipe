import React, { useState } from 'react';

const InterviewSetup = ({ onSessionCreate }) => {
  const [formData, setFormData] = useState({
    candidateName: '',
    interviewerName: '',
    position: '',
    gazeThreshold: 20,
    headPoseThreshold: 40,
    suspiciousTimeThreshold: 1,
    alertSensitivity: 'medium'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const sessionData = {
      candidateName: formData.candidateName,
      interviewerName: formData.interviewerName,
      position: formData.position,
      settings: {
        gazeThreshold: formData.gazeThreshold,
        headPoseThreshold: formData.headPoseThreshold,
        suspiciousTimeThreshold: formData.suspiciousTimeThreshold,
        alertSensitivity: formData.alertSensitivity
      }
    };

    onSessionCreate(sessionData);
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  return (
    <div className="setup-container">
      <div className="setup-card">
        <h1>Anti-Cheating Interview Setup</h1>
        <p>Configure your video interview session with real-time cheating detection</p>
        
        <form onSubmit={handleSubmit} className="setup-form">
          <div className="form-group">
            <label>Candidate Name</label>
            <input
              type="text"
              name="candidateName"
              value={formData.candidateName}
              onChange={handleChange}
              required
              placeholder="Enter candidate's name"
            />
          </div>

          <div className="form-group">
            <label>Interviewer Name</label>
            <input
              type="text"
              name="interviewerName"
              value={formData.interviewerName}
              onChange={handleChange}
              required
              placeholder="Enter interviewer's name"
            />
          </div>

          <div className="form-group">
            <label>Position</label>
            <input
              type="text"
              name="position"
              value={formData.position}
              onChange={handleChange}
              placeholder="Enter job position"
            />
          </div>

          <div className="settings-section">
            <h3>Detection Settings</h3>
            
            <div className="form-group">
              <label>Gaze Deviation Threshold (degrees)</label>
              <input
                type="number"
                name="gazeThreshold"
                value={formData.gazeThreshold}
                onChange={handleChange}
                min="10"
                max="90"
                step="5"
              />
              <small>Angle beyond which gaze is considered suspicious</small>
            </div>

            <div className="form-group">
              <label>Head Pose Threshold (degrees)</label>
              <input
                type="number"
                name="headPoseThreshold"
                value={formData.headPoseThreshold}
                onChange={handleChange}
                min="15"
                max="90"
                step="5"
              />
              <small>Head rotation angle threshold for alerts</small>
            </div>

            <div className="form-group">
              <label>Suspicious Time Threshold (seconds)</label>
              <input
                type="number"
                name="suspiciousTimeThreshold"
                value={formData.suspiciousTimeThreshold}
                onChange={handleChange}
                min="1"
                max="10"
                step="0.5"
              />
              <small>Duration of suspicious behavior before alert</small>
            </div>

            <div className="form-group">
              <label>Alert Sensitivity</label>
              <select
                name="alertSensitivity"
                value={formData.alertSensitivity}
                onChange={handleChange}
              >
                <option value="low">Low - Fewer alerts</option>
                <option value="medium">Medium - Balanced</option>
                <option value="high">High - Maximum detection</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            Start Interview Session
          </button>
        </form>
      </div>
    </div>
  );
};

export default InterviewSetup;
