import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  candidateName: {
    type: String,
    required: true
  },
  interviewerName: {
    type: String,
    required: true
  },
  position: String,
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: Date,
  status: {
    type: String,
    enum: ['active', 'completed', 'terminated'],
    default: 'active'
  },
  cheatingScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  totalCheatingIncidents: {
    type: Number,
    default: 0
  },
  settings: {
    gazeThreshold: { type: Number, default: 30 }, // degrees
    headPoseThreshold: { type: Number, default: 45 }, // degrees
    suspiciousTimeThreshold: { type: Number, default: 3 }, // seconds
    alertSensitivity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
  }
}, {
  timestamps: true
});

const Session = mongoose.model('Session', sessionSchema);
export default Session;
