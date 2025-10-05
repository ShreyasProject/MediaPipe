import express from 'express';
import Analysis from '../models/Analysis.js';

const router = express.Router();

// @route   POST /api/analysis
// @desc    Save analysis results
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { sessionId, detections, frameMetadata, analysisType, userId } = req.body;

    if (!sessionId || !detections) {
      return res.status(400).json({
        success: false,
        message: 'Session ID and detections are required'
      });
    }

    const analysis = new Analysis({
      sessionId,
      userId: userId || 'anonymous',
      detections,
      frameMetadata,
      analysisType: analysisType || 'pose_detection'
    });

    const savedAnalysis = await analysis.save();

    res.status(201).json({
      success: true,
      data: savedAnalysis,
      message: 'Analysis saved successfully'
    });

  } catch (error) {
    console.error('Error saving analysis:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while saving analysis',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @route   GET /api/analysis/:sessionId
// @desc    Get analysis results for a session
// @access  Public
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50, page = 1 } = req.query;

    const analyses = await Analysis.find({ sessionId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Analysis.countDocuments({ sessionId });

    res.json({
      success: true,
      data: analyses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching analysis:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching analysis'
    });
  }
});

// @route   GET /api/analysis/stats/:sessionId
// @desc    Get analysis statistics for a session
// @access  Public
router.get('/stats/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const stats = await Analysis.aggregate([
      { $match: { sessionId } },
      {
        $group: {
          _id: '$analysisType',
          count: { $sum: 1 },
          avgConfidence: { $avg: '$detections.confidence' },
          lastDetection: { $max: '$createdAt' }
        }
      }
    ]);

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching analysis stats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching analysis statistics'
    });
  }
});

// @route   DELETE /api/analysis/:sessionId
// @desc    Delete analysis data for a session
// @access  Public
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const result = await Analysis.deleteMany({ sessionId });

    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} analysis records`,
      deletedCount: result.deletedCount
    });

  } catch (error) {
    console.error('Error deleting analysis:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting analysis'
    });
  }
});

export default router;
