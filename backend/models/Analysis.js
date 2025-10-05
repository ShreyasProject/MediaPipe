import mongoose from 'mongoose';

const landmarkSchema = new mongoose.Schema({
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  z: { type: Number, default: 0 },
  visibility: { type: Number, default: 1 }
});

const detectionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['pose', 'face', 'hand', 'object'],
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    required: true
  },
  landmarks: [landmarkSchema],
  boundingBox: {
    x: Number,
    y: Number,
    width: Number,
    height: Number
  },
  label: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const analysisSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: String,
    default: 'anonymous'
  },
  detections: [detectionSchema],
  frameMetadata: {
    width: Number,
    height: Number,
    fps: Number,
    duration: Number
  },
  analysisType: {
    type: String,
    enum: ['pose_detection', 'face_detection', 'hand_tracking', 'object_detection'],
    default: 'pose_detection'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400 // Expires after 24 hours
  }
}, {
  timestamps: true
});

// Indexes for better performance
analysisSchema.index({ sessionId: 1, createdAt: -1 });
analysisSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

const Analysis = mongoose.model('Analysis', analysisSchema);

export default Analysis;
