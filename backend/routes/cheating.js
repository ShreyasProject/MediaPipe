import express from 'express';
import CheatingIncident from '../models/CheatingIncident.js';
import Session from '../models/Session.js';

const router = express.Router();

// Report cheating incident
router.post('/incident', async (req, res) => {
  try {
    const { sessionId, incidentType, severity, confidence, duration, gazeData, description, frameData } = req.body;

    if (!sessionId || !incidentType || !severity || confidence === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Required fields missing'
      });
    }

    // Create incident
    const incident = new CheatingIncident({
      sessionId,
      incidentType,
      severity,
      confidence,
      duration,
      gazeData,
      description,
      frameData
    });

    const savedIncident = await incident.save();

    // Update session cheating statistics
    await updateSessionStats(sessionId, severity);

    res.status(201).json({
      success: true,
      data: savedIncident,
      message: 'Cheating incident recorded'
    });

  } catch (error) {
    console.error('Error recording incident:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording cheating incident'
    });
  }
});

// Get cheating incidents for session
router.get('/incidents/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50, page = 1, severity, incidentType } = req.query;

    const query = { sessionId };
    if (severity) query.severity = severity;
    if (incidentType) query.incidentType = incidentType;

    const incidents = await CheatingIncident.find(query)
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await CheatingIncident.countDocuments(query);

    res.json({
      success: true,
      data: incidents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching incidents:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching cheating incidents'
    });
  }
});

// Get cheating analytics for session
router.get('/analytics/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const analytics = await CheatingIncident.aggregate([
      { $match: { sessionId } },
      {
        $group: {
          _id: {
            type: '$incidentType',
            severity: '$severity'
          },
          count: { $sum: 1 },
          avgConfidence: { $avg: '$confidence' },
          avgDuration: { $avg: '$duration' },
          lastIncident: { $max: '$timestamp' }
        }
      },
      {
        $group: {
          _id: '$_id.type',
          severityBreakdown: {
            $push: {
              severity: '$_id.severity',
              count: '$count',
              avgConfidence: '$avgConfidence',
              avgDuration: '$avgDuration'
            }
          },
          totalCount: { $sum: '$count' },
          lastIncident: { $max: '$lastIncident' }
        }
      }
    ]);

    // Get session info
    const session = await Session.findOne({ sessionId }, 'cheatingScore totalCheatingIncidents');

    res.json({
      success: true,
      data: {
        analytics,
        sessionStats: session
      }
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching cheating analytics'
    });
  }
});

// Helper function to update session statistics
async function updateSessionStats(sessionId, severity) {
  const severityScores = { low: 1, medium: 3, high: 7, critical: 15 };
  const scoreIncrease = severityScores[severity] || 1;

  await Session.findOneAndUpdate(
    { sessionId },
    {
      $inc: {
        totalCheatingIncidents: 1,
        cheatingScore: scoreIncrease
      }
    }
  );
}

export default router;
