import { useRef, useCallback, useState } from 'react';
import { FaceMesh } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { FACEMESH_TESSELATION, FACEMESH_RIGHT_EYE, FACEMESH_LEFT_EYE } from '@mediapipe/face_mesh';
import { reportCheatingIncident } from '../utils/apiClient';

const useFaceMeshDetection = ({ videoRef, canvasRef, session, socket, onCheatingDetected }) => {
  const faceMeshRef = useRef(null);
  const cameraRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cheatingMetrics, setCheatingMetrics] = useState({
    totalScore: 0,
    totalIncidents: 0,
    gazeAngle: { x: 0, y: 0 },
    headPose: { yaw: 0, pitch: 0, roll: 0 }
  });

  // Tracking states with more sensitive defaults
  const suspiciousStateRef = useRef({
    lookingAway: false,
    lookingDown: false,
    lookingLeft: false,
    lookingRight: false,
    startTime: null,
    lastAlertTime: 0,
    frameCount: 0
  });

  // Improved gaze direction calculation using eye landmarks
  const calculateGazeDirection = useCallback((landmarks) => {
    if (!landmarks || landmarks.length < 468) return { x: 0, y: 0 };

    try {
      // More precise eye landmark indices
      const leftEyeIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
      const rightEyeIndices = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
      
      // Get eye centers more accurately
      const leftEyePoints = leftEyeIndices.map(i => landmarks[i]);
      const rightEyePoints = rightEyeIndices.map(i => landmarks[i]);
      
      const leftEyeCenter = getAveragePoint(leftEyePoints);
      const rightEyeCenter = getAveragePoint(rightEyePoints);
      
      // Face center points for reference
      const noseTip = landmarks[1];
      const noseBridge = landmarks[168];
      const faceCenter = landmarks[10]; // Top of upper lip
      
      // Calculate eye direction relative to face center
      const eyeCenter = {
        x: (leftEyeCenter.x + rightEyeCenter.x) / 2,
        y: (leftEyeCenter.y + rightEyeCenter.y) / 2
      };
      
      // More sensitive gaze calculation
      const gazeX = (eyeCenter.x - noseTip.x) * 200; // Increased sensitivity
      const gazeY = (eyeCenter.y - faceCenter.y) * 150; // Increased sensitivity
      
      return { x: gazeX, y: gazeY };
      
    } catch (error) {
      console.error('Error calculating gaze:', error);
      return { x: 0, y: 0 };
    }
  }, []);

  // Improved head pose calculation
  const calculateHeadPose = useCallback((landmarks) => {
    if (!landmarks || landmarks.length < 468) return { yaw: 0, pitch: 0, roll: 0 };

    try {
      // Key facial landmarks for pose estimation
      const noseTip = landmarks[1];
      const noseBase = landmarks[168];
      const leftEyeOuter = landmarks[33];
      const rightEyeOuter = landmarks[362];
      const leftMouth = landmarks[61];
      const rightMouth = landmarks[291];
      const chin = landmarks[18];
      const forehead = landmarks[10];
      
      // Calculate face width and height
      const faceWidth = Math.abs(rightEyeOuter.x - leftEyeOuter.x);
      const faceHeight = Math.abs(forehead.y - chin.y);
      
      // Yaw (left-right head rotation)
      const noseOffsetX = noseTip.x - (leftEyeOuter.x + rightEyeOuter.x) / 2;
      const yaw = (noseOffsetX / faceWidth) * 90; // Convert to degrees
      
      // Pitch (up-down head rotation)  
      const eyeLevel = (leftEyeOuter.y + rightEyeOuter.y) / 2;
      const noseOffsetY = noseTip.y - eyeLevel;
      const pitch = (noseOffsetY / faceHeight) * 60; // Convert to degrees
      
      // Roll (head tilt)
      const eyeAngle = Math.atan2(
        rightEyeOuter.y - leftEyeOuter.y,
        rightEyeOuter.x - leftEyeOuter.x
      );
      const roll = (eyeAngle * 180) / Math.PI;
      
      return { yaw, pitch, roll };
      
    } catch (error) {
      console.error('Error calculating head pose:', error);
      return { yaw: 0, pitch: 0, roll: 0 };
    }
  }, []);

  // More sensitive cheating behavior analysis
  const analyzeCheatingBehavior = useCallback((gazeAngle, headPose, landmarks) => {
    const currentTime = Date.now();
    const { gazeThreshold = 15, headPoseThreshold = 25, suspiciousTimeThreshold = 1.5 } = session.settings;
    
    let incidents = [];
    suspiciousStateRef.current.frameCount++;

    // More sensitive gaze deviation detection
    const gazeDeviationX = Math.abs(gazeAngle.x);
    const gazeDeviationY = Math.abs(gazeAngle.y);
    const totalGazeDeviation = Math.sqrt(gazeAngle.x ** 2 + gazeAngle.y ** 2);
    
    // Debug logging (remove in production)
    if (suspiciousStateRef.current.frameCount % 30 === 0) { // Log every 30 frames
      console.log('Gaze Analysis:', {
        gazeX: gazeAngle.x.toFixed(2),
        gazeY: gazeAngle.y.toFixed(2),
        headYaw: headPose.yaw.toFixed(2),
        headPitch: headPose.pitch.toFixed(2),
        gazeDeviation: totalGazeDeviation.toFixed(2),
        threshold: gazeThreshold
      });
    }

    // Check for looking left
    if (gazeAngle.x < -gazeThreshold || headPose.yaw < -headPoseThreshold) {
      if (!suspiciousStateRef.current.lookingLeft) {
        suspiciousStateRef.current.lookingLeft = true;
        suspiciousStateRef.current.startTime = currentTime;
        console.log('Started looking left');
      } else if (currentTime - suspiciousStateRef.current.startTime > suspiciousTimeThreshold * 1000) {
        incidents.push(createIncident('looking_away', 'medium', 0.8, 'Looking to the left - potential screen reading'));
        suspiciousStateRef.current.lookingLeft = false;
      }
    } else {
      suspiciousStateRef.current.lookingLeft = false;
    }

    // Check for looking right
    if (gazeAngle.x > gazeThreshold || headPose.yaw > headPoseThreshold) {
      if (!suspiciousStateRef.current.lookingRight) {
        suspiciousStateRef.current.lookingRight = true;
        suspiciousStateRef.current.startTime = currentTime;
        console.log('Started looking right');
      } else if (currentTime - suspiciousStateRef.current.startTime > suspiciousTimeThreshold * 1000) {
        incidents.push(createIncident('looking_away', 'medium', 0.8, 'Looking to the right - potential screen reading'));
        suspiciousStateRef.current.lookingRight = false;
      }
    } else {
      suspiciousStateRef.current.lookingRight = false;
    }

    // Check for looking down (phone/notes)
    if (gazeAngle.y > gazeThreshold || headPose.pitch > 20) {
      if (!suspiciousStateRef.current.lookingDown) {
        suspiciousStateRef.current.lookingDown = true;
        suspiciousStateRef.current.startTime = currentTime;
        console.log('Started looking down');
      } else if (currentTime - suspiciousStateRef.current.startTime > suspiciousTimeThreshold * 1000) {
        incidents.push(createIncident('looking_down', 'high', 0.9, 'Looking down - potential phone or notes use'));
        suspiciousStateRef.current.lookingDown = false;
      }
    } else {
      suspiciousStateRef.current.lookingDown = false;
    }

    // General gaze deviation
    if (totalGazeDeviation > gazeThreshold) {
      if (!suspiciousStateRef.current.lookingAway) {
        suspiciousStateRef.current.lookingAway = true;
        suspiciousStateRef.current.startTime = currentTime;
        console.log('Started looking away, deviation:', totalGazeDeviation);
      } else if (currentTime - suspiciousStateRef.current.startTime > suspiciousTimeThreshold * 1000) {
        const severity = totalGazeDeviation > gazeThreshold * 2 ? 'high' : 'medium';
        incidents.push(createIncident('gaze_deviation', severity, 0.7, 
          `Gaze deviation: ${totalGazeDeviation.toFixed(1)}° (threshold: ${gazeThreshold}°)`));
        suspiciousStateRef.current.lookingAway = false;
      }
    } else {
      suspiciousStateRef.current.lookingAway = false;
    }

    // Immediate alert for testing (remove after testing)
    if (totalGazeDeviation > gazeThreshold * 0.5) { // Lower threshold for immediate feedback
      const timeSinceLastAlert = currentTime - suspiciousStateRef.current.lastAlertTime;
      if (timeSinceLastAlert > 2000) { // Alert every 2 seconds max
        incidents.push(createIncident('gaze_deviation', 'low', 0.6, 
          `Real-time: Looking away detected (${totalGazeDeviation.toFixed(1)}°)`));
      }
    }

    return incidents;

  }, [session.settings]);

  // Helper function to create incident objects
  const createIncident = (type, severity, confidence, description) => ({
    type,
    severity,
    confidence,
    description,
    timestamp: Date.now()
  });

  // Process detection results with improved accuracy
  const onResults = useCallback((results) => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    canvas.width = results.image.width;
    canvas.height = results.image.height;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const landmarks = results.multiFaceLandmarks[0];

      // Draw face mesh with different colors for eyes
      drawConnectors(ctx, landmarks, FACEMESH_TESSELATION, { color: '#C0C0C070', lineWidth: 1 });
      drawConnectors(ctx, landmarks, FACEMESH_RIGHT_EYE, { color: '#FF3030', lineWidth: 1 });
      drawConnectors(ctx, landmarks, FACEMESH_LEFT_EYE, { color: '#30FF30', lineWidth: 1 });

      // Calculate metrics
      const gazeAngle = calculateGazeDirection(landmarks);
      const headPose = calculateHeadPose(landmarks);

      // Update metrics
      setCheatingMetrics(prev => ({
        ...prev,
        gazeAngle,
        headPose
      }));

      // Analyze for cheating with improved detection
      const incidents = analyzeCheatingBehavior(gazeAngle, headPose, landmarks);

      // Process and report incidents
      incidents.forEach(async (incident) => {
        const alertData = {
          sessionId: session.sessionId,
          incidentType: incident.type,
          severity: incident.severity,
          confidence: incident.confidence,
          gazeData: {
            gazeAngleX: gazeAngle.x,
            gazeAngleY: gazeAngle.y,
            headPoseYaw: headPose.yaw,
            headPosePitch: headPose.pitch,
            headPoseRoll: headPose.roll
          },
          description: incident.description,
          frameData: {
            width: canvas.width,
            height: canvas.height
          }
        };

        try {
          await reportCheatingIncident(alertData);
          
          // Update local metrics
          setCheatingMetrics(prev => ({
            ...prev,
            totalIncidents: prev.totalIncidents + 1,
            totalScore: Math.min(prev.totalScore + getSeverityScore(incident.severity), 100)
          }));

          // Notify parent component
          onCheatingDetected({
            ...alertData,
            timestamp: new Date()
          });

          // Send real-time alert via socket
          if (socket) {
            socket.emit('cheating-detected', alertData);
          }

          // Update last alert time
          suspiciousStateRef.current.lastAlertTime = Date.now();

        } catch (error) {
          console.error('Error reporting incident:', error);
        }
      });

      // Draw enhanced gaze indicator
      drawEnhancedGazeIndicator(ctx, landmarks, gazeAngle, headPose);
      
    } else {
      // No face detected - this is also suspicious
      const timeSinceLastAlert = Date.now() - suspiciousStateRef.current.lastAlertTime;
      if (timeSinceLastAlert > 3000) {
        reportCheatingIncident({
          sessionId: session.sessionId,
          incidentType: 'face_not_detected',
          severity: 'medium',
          confidence: 1,
          description: 'Face not detected in frame - candidate may be away',
          frameData: { width: canvas.width, height: canvas.height }
        }).catch(console.error);
        
        suspiciousStateRef.current.lastAlertTime = Date.now();
      }
    }

    ctx.restore();
  }, [session.sessionId, socket, onCheatingDetected, calculateGazeDirection, calculateHeadPose, analyzeCheatingBehavior]);

  // Start detection with improved settings
  const startDetection = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Initialize FaceMesh with better settings
      const faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
      });

      faceMesh.setOptions({
        maxNumFaces: 1, // Focus on one face for better accuracy
        refineLandmarks: true, // Enable refined landmarks
        minDetectionConfidence: 0.7, // Higher confidence
        minTrackingConfidence: 0.7
      });

      faceMesh.onResults(onResults);
      faceMeshRef.current = faceMesh;

      // Start camera with better settings
      const camera = new Camera(videoRef.current, {
        onFrame: async () => {
          if (faceMeshRef.current) {
            await faceMeshRef.current.send({ image: videoRef.current });
          }
        },
        width: 640, // Lower resolution for better performance
        height: 480
      });

      await camera.start();
      cameraRef.current = camera;

      setIsLoading(false);
      console.log('Face detection started with enhanced sensitivity');

    } catch (err) {
      console.error('Detection initialization error:', err);
      setError('Failed to initialize face detection');
      setIsLoading(false);
    }
  }, [onResults]);

  // Stop detection
  const stopDetection = useCallback(async () => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
    
    if (faceMeshRef.current) {
      faceMeshRef.current.close();
      faceMeshRef.current = null;
    }

    // Reset tracking states
    suspiciousStateRef.current = {
      lookingAway: false,
      lookingDown: false,
      lookingLeft: false,
      lookingRight: false,
      startTime: null,
      lastAlertTime: 0,
      frameCount: 0
    };
  }, []);

  return {
    startDetection,
    stopDetection,
    isLoading,
    error,
    cheatingMetrics
  };
};

// Helper functions
const getAveragePoint = (points) => {
  const sum = points.reduce((acc, point) => ({
    x: acc.x + point.x,
    y: acc.y + point.y
  }), { x: 0, y: 0 });
  
  return {
    x: sum.x / points.length,
    y: sum.y / points.length
  };
};

const getSeverityScore = (severity) => {
  const scores = { low: 1, medium: 3, high: 7, critical: 15 };
  return scores[severity] || 1;
};

const drawEnhancedGazeIndicator = (ctx, landmarks, gazeAngle, headPose) => {
  if (!landmarks || landmarks.length < 468) return;

  const noseTip = landmarks[1];
  const canvasX = noseTip.x * ctx.canvas.width;
  const canvasY = noseTip.y * ctx.canvas.height;

  // Draw gaze direction arrow with color coding
  const arrowLength = 60;
  const arrowX = canvasX + (gazeAngle.x * arrowLength / 100);
  const arrowY = canvasY + (gazeAngle.y * arrowLength / 100);

  // Color code based on deviation
  const deviation = Math.sqrt(gazeAngle.x ** 2 + gazeAngle.y ** 2);
  let color = '#00FF00'; // Green for normal
  if (deviation > 10) color = '#FFFF00'; // Yellow for slight deviation
  if (deviation > 20) color = '#FF9900'; // Orange for moderate deviation
  if (deviation > 30) color = '#FF0000'; // Red for high deviation

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(canvasX, canvasY);
  ctx.lineTo(arrowX, arrowY);
  ctx.stroke();

  // Draw arrow head
  const headLength = 15;
  const angle = Math.atan2(arrowY - canvasY, arrowX - canvasX);
  
  ctx.beginPath();
  ctx.moveTo(arrowX, arrowY);
  ctx.lineTo(
    arrowX - headLength * Math.cos(angle - Math.PI / 6),
    arrowY - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(arrowX, arrowY);
  ctx.lineTo(
    arrowX - headLength * Math.cos(angle + Math.PI / 6),
    arrowY - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();

  // Draw deviation text
  ctx.fillStyle = color;
  ctx.font = '16px Arial';
  ctx.fillText(`Gaze: ${deviation.toFixed(1)}°`, canvasX + 20, canvasY - 20);
  ctx.fillText(`Head: ${Math.abs(headPose.yaw).toFixed(1)}°`, canvasX + 20, canvasY - 5);
};

export { useFaceMeshDetection };
