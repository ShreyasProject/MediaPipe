import mongoose from 'mongoose';

const cheatingIncidentSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  incidentType: {
    type: String,
    enum: [
      'gaze_deviation', 
      'head_pose_suspicious', 
      'looking_down', 
      'looking_away', 
      'face_not_detected',
      'multiple_faces',
      'phone_detected'
    ],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    required: true
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  gazeData: {
    gazeAngleX: Number,
    gazeAngleY: Number,
    headPoseYaw: Number,
    headPosePitch: Number,
    headPoseRoll: Number
  },
  description: String,
  timestamp: {
    type: Date,
    default: Date.now
  },
  frameData: {
    width: Number,
    height: Number
  }
}, {
  timestamps: true
});

// Index for efficient queries
cheatingIncidentSchema.index({ sessionId: 1, timestamp: -1 });
cheatingIncidentSchema.index({ incidentType: 1, severity: 1 });

const CheatingIncident = mongoose.model('CheatingIncident', cheatingIncidentSchema);
export default CheatingIncident;
