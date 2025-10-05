import express from 'express';
import Session from '../models/Session.js';

const router = express.Router();

// Create new interview session
router.post('/', async (req, res) => {
  try {
    const { candidateName, interviewerName, position, settings } = req.body;
    
    if (!candidateName || !interviewerName) {
      return res.status(400).json({
        success: false,
        message: 'Candidate name and interviewer name are required'
      });
    }

    const sessionId = `interview_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session = new Session({
      sessionId,
      candidateName,
      interviewerName,
      position,
      settings: settings || {}
    });

    const savedSession = await session.save();

    res.status(201).json({
      success: true,
      data: savedSession,
      message: 'Interview session created successfully'
    });

  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating session'
    });
  }
});

// Get session details
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await Session.findOne({ sessionId });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    res.json({
      success: true,
      data: session
    });

  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching session'
    });
  }
});

// Update session (end interview, update cheating score)
router.put('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const updates = req.body;

    const session = await Session.findOneAndUpdate(
      { sessionId },
      updates,
      { new: true, runValidators: true }
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    res.json({
      success: true,
      data: session,
      message: 'Session updated successfully'
    });

  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating session'
    });
  }
});

export default router;
