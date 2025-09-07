const express = require('express');
const { body, validationResult, query } = require('express-validator');
const axios = require('axios');
const SocialPost = require('../models/SocialPost');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get social media posts
// @route   GET /api/social/posts
// @access  Private (Officials and Analysts)
router.get('/posts', protect, authorize('official', 'analyst'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('platform').optional().isIn(['twitter', 'facebook', 'instagram', 'youtube', 'linkedin', 'reddit']),
  query('hazardType').optional().isIn(['tsunami', 'cyclone', 'flood', 'storm_surge', 'high_waves', 'coastal_erosion', 'oil_spill', 'marine_pollution', 'severe_weather', 'other']),
  query('sentiment').optional().isIn(['positive', 'negative', 'neutral', 'panic', 'fear', 'awareness', 'concern']),
  query('isHazardRelated').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build query
    let query = { isActive: true };

    if (req.query.platform) query.platform = req.query.platform;
    if (req.query.hazardType) query['aiAnalysis.hazardType'] = req.query.hazardType;
    if (req.query.sentiment) query['aiAnalysis.sentiment'] = req.query.sentiment;
    if (req.query.isHazardRelated !== undefined) {
      query['aiAnalysis.isHazardRelated'] = req.query.isHazardRelated === 'true';
    }

    // Location-based filtering
    if (req.query.lat && req.query.lng && req.query.radius) {
      const lat = parseFloat(req.query.lat);
      const lng = parseFloat(req.query.lng);
      const radius = parseInt(req.query.radius) || 50000; // meters

      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          $maxDistance: radius
        }
      };
    }

    // Date range filtering
    if (req.query.startDate || req.query.endDate) {
      query.publishedAt = {};
      if (req.query.startDate) {
        query.publishedAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.publishedAt.$lte = new Date(req.query.endDate);
      }
    }

    const posts = await SocialPost.find(query)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await SocialPost.countDocuments(query);

    res.status(200).json({
      success: true,
      count: posts.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: posts
    });
  } catch (error) {
    console.error('Get social posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching social media posts'
    });
  }
});

// @desc    Get hazard-related posts
// @route   GET /api/social/hazard-posts
// @access  Private (Officials and Analysts)
router.get('/hazard-posts', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const options = {
      hazardType: req.query.hazardType,
      sentiment: req.query.sentiment,
      platform: req.query.platform,
      location: req.query.lat && req.query.lng ? 
        [parseFloat(req.query.lng), parseFloat(req.query.lat)] : undefined,
      maxDistance: parseInt(req.query.radius) || 50000,
      limit: parseInt(req.query.limit) || 50
    };

    const posts = await SocialPost.findHazardRelated(options);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts
    });
  } catch (error) {
    console.error('Get hazard posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching hazard-related posts'
    });
  }
});

// @desc    Get sentiment analysis
// @route   GET /api/social/sentiment-analysis
// @access  Private (Officials and Analysts)
router.get('/sentiment-analysis', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const analysis = await SocialPost.getSentimentAnalysis(timeframe);

    res.status(200).json({
      success: true,
      timeframe,
      data: analysis
    });
  } catch (error) {
    console.error('Get sentiment analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching sentiment analysis'
    });
  }
});

// @desc    Get trending keywords
// @route   GET /api/social/trending-keywords
// @access  Private (Officials and Analysts)
router.get('/trending-keywords', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const limit = parseInt(req.query.limit) || 20;
    const keywords = await SocialPost.getTrendingKeywords(timeframe, limit);

    res.status(200).json({
      success: true,
      timeframe,
      data: keywords
    });
  } catch (error) {
    console.error('Get trending keywords error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching trending keywords'
    });
  }
});

// @desc    Get platform statistics
// @route   GET /api/social/platform-stats
// @access  Private (Officials and Analysts)
router.get('/platform-stats', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const stats = await SocialPost.getPlatformStats(timeframe);

    res.status(200).json({
      success: true,
      timeframe,
      data: stats
    });
  } catch (error) {
    console.error('Get platform stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching platform statistics'
    });
  }
});

// @desc    Analyze social media content
// @route   POST /api/social/analyze
// @access  Private (Officials and Analysts)
router.post('/analyze', protect, authorize('official', 'analyst'), [
  body('text')
    .trim()
    .isLength({ min: 1, max: 5000 })
    .withMessage('Text must be between 1 and 5000 characters'),
  body('platform')
    .optional()
    .isIn(['twitter', 'facebook', 'instagram', 'youtube', 'linkedin', 'reddit'])
    .withMessage('Invalid platform')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { text, platform } = req.body;

    // Call AI service for analysis
    try {
      const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8001';
      const response = await axios.post(`${aiServiceUrl}/analyze`, {
        text,
        platform
      }, {
        timeout: 10000
      });

      res.status(200).json({
        success: true,
        data: response.data
      });
    } catch (aiError) {
      console.error('AI service error:', aiError.message);
      res.status(503).json({
        success: false,
        message: 'AI analysis service is currently unavailable'
      });
    }
  } catch (error) {
    console.error('Analyze content error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error analyzing content'
    });
  }
});

// @desc    Collect social media data (manual trigger)
// @route   POST /api/social/collect
// @access  Private (Officials and Analysts)
router.post('/collect', protect, authorize('official', 'analyst'), [
  body('platform')
    .isIn(['twitter', 'facebook', 'youtube'])
    .withMessage('Invalid platform'),
  body('keywords')
    .isArray({ min: 1 })
    .withMessage('Keywords must be an array with at least one item'),
  body('location')
    .optional()
    .isObject()
    .withMessage('Location must be an object'),
  body('maxResults')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Max results must be between 1 and 1000')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { platform, keywords, location, maxResults = 100 } = req.body;

    // This would typically call external APIs to collect data
    // For now, we'll simulate the collection process
    const collectionResult = {
      platform,
      keywords,
      location,
      maxResults,
      collectedAt: new Date(),
      status: 'completed',
      message: 'Data collection initiated successfully'
    };

    // Emit real-time update
    if (req.io) {
      req.io.emit('social-data-collection', {
        platform,
        keywords,
        status: 'started',
        timestamp: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: collectionResult
    });
  } catch (error) {
    console.error('Collect social data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error collecting social media data'
    });
  }
});

// @desc    Update social post engagement
// @route   PUT /api/social/posts/:id/engagement
// @access  Private (Officials and Analysts)
router.put('/posts/:id/engagement', protect, authorize('official', 'analyst'), [
  body('likes').optional().isInt({ min: 0 }),
  body('shares').optional().isInt({ min: 0 }),
  body('comments').optional().isInt({ min: 0 }),
  body('retweets').optional().isInt({ min: 0 }),
  body('views').optional().isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const post = await SocialPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Social post not found'
      });
    }

    const engagementData = {};
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        engagementData[key] = req.body[key];
      }
    });

    await post.updateEngagement(engagementData);

    res.status(200).json({
      success: true,
      data: post.engagement
    });
  } catch (error) {
    console.error('Update engagement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating engagement'
    });
  }
});

// @desc    Flag social post
// @route   POST /api/social/posts/:id/flag
// @access  Private (Officials and Analysts)
router.post('/posts/:id/flag', protect, authorize('official', 'analyst'), [
  body('reason')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Flag reason must be between 1 and 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const post = await SocialPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Social post not found'
      });
    }

    await post.flag(req.body.reason);

    res.status(200).json({
      success: true,
      message: 'Post flagged successfully'
    });
  } catch (error) {
    console.error('Flag post error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error flagging post'
    });
  }
});

module.exports = router;
