const express = require('express');
const { query, validationResult } = require('express-validator');
const Report = require('../models/Report');
const SocialPost = require('../models/SocialPost');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get dashboard overview statistics
// @route   GET /api/dashboard/overview
// @access  Private (Officials and Analysts)
router.get('/overview', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);

    // Get report statistics
    const reportStats = await Report.aggregate([
      {
        $match: {
          createdAt: { $gte: hoursAgo }
        }
      },
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          pendingReports: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          validatedReports: {
            $sum: { $cond: [{ $eq: ['$status', 'validated'] }, 1, 0] }
          },
          criticalReports: {
            $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] }
          },
          avgUrgencyScore: { $avg: '$urgencyScore' }
        }
      }
    ]);

    // Get social media statistics
    const socialStats = await SocialPost.aggregate([
      {
        $match: {
          publishedAt: { $gte: hoursAgo },
          isActive: true
        }
      },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          hazardRelatedPosts: {
            $sum: { $cond: [{ $eq: ['$aiAnalysis.isHazardRelated', true] }, 1, 0] }
          },
          avgEngagement: {
            $avg: { $add: ['$engagement.likes', '$engagement.shares', '$engagement.comments'] }
          }
        }
      }
    ]);

    // Get user statistics
    const userStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          activeUsers: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      }
    ]);

    const overview = {
      timeframe,
      reports: reportStats[0] || {
        totalReports: 0,
        pendingReports: 0,
        validatedReports: 0,
        criticalReports: 0,
        avgUrgencyScore: 0
      },
      socialMedia: socialStats[0] || {
        totalPosts: 0,
        hazardRelatedPosts: 0,
        avgEngagement: 0
      },
      users: userStats.reduce((acc, stat) => {
        acc[stat._id] = {
          total: stat.count,
          active: stat.activeUsers
        };
        return acc;
      }, {})
    };

    res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    console.error('Get dashboard overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard overview'
    });
  }
});

// @desc    Get hazard hotspots
// @route   GET /api/dashboard/hotspots
// @access  Private (Officials and Analysts)
router.get('/hotspots', protect, authorize('official', 'analyst'), [
  query('timeframe').optional().isInt({ min: 1, max: 168 }).withMessage('Timeframe must be between 1 and 168 hours'),
  query('minReports').optional().isInt({ min: 1 }).withMessage('Min reports must be a positive integer'),
  query('radius').optional().isInt({ min: 1000, max: 100000 }).withMessage('Radius must be between 1000 and 100000 meters')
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

    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const minReports = parseInt(req.query.minReports) || 3;
    const radius = parseInt(req.query.radius) || 10000; // meters
    const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);

    // Get reports within timeframe
    const reports = await Report.find({
      createdAt: { $gte: hoursAgo },
      'location.coordinates': { $exists: true, $ne: null }
    }).select('location hazardType severity status createdAt');

    // Group reports by location clusters
    const hotspots = [];
    const processedLocations = new Set();

    reports.forEach(report => {
      const [lng, lat] = report.location.coordinates;
      const locationKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;

      if (processedLocations.has(locationKey)) return;

      // Find nearby reports
      const nearbyReports = reports.filter(otherReport => {
        const [otherLng, otherLat] = otherReport.location.coordinates;
        const distance = calculateDistance(lat, lng, otherLat, otherLng);
        return distance <= radius;
      });

      if (nearbyReports.length >= minReports) {
        const hazardTypes = [...new Set(nearbyReports.map(r => r.hazardType))];
        const severities = nearbyReports.map(r => r.severity);
        const criticalCount = severities.filter(s => s === 'critical').length;
        const highCount = severities.filter(s => s === 'high').length;

        hotspots.push({
          id: `hotspot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          center: { lat, lng },
          radius,
          reportCount: nearbyReports.length,
          hazardTypes,
          severity: criticalCount > 0 ? 'critical' : highCount > 0 ? 'high' : 'medium',
          criticalReports: criticalCount,
          highReports: highCount,
          latestReport: Math.max(...nearbyReports.map(r => r.createdAt.getTime())),
          reports: nearbyReports.map(r => ({
            id: r._id,
            hazardType: r.hazardType,
            severity: r.severity,
            status: r.status,
            createdAt: r.createdAt
          }))
        });

        // Mark all nearby locations as processed
        nearbyReports.forEach(nearbyReport => {
          const [nearbyLng, nearbyLat] = nearbyReport.location.coordinates;
          const nearbyKey = `${nearbyLat.toFixed(4)},${nearbyLng.toFixed(4)}`;
          processedLocations.add(nearbyKey);
        });
      }
    });

    // Sort hotspots by severity and report count
    hotspots.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return b.reportCount - a.reportCount;
    });

    res.status(200).json({
      success: true,
      data: {
        timeframe,
        minReports,
        radius,
        hotspots,
        totalHotspots: hotspots.length
      }
    });
  } catch (error) {
    console.error('Get hotspots error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching hotspots'
    });
  }
});

// @desc    Get hazard type distribution
// @route   GET /api/dashboard/hazard-distribution
// @access  Private (Officials and Analysts)
router.get('/hazard-distribution', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);

    // Get report distribution by hazard type
    const reportDistribution = await Report.aggregate([
      {
        $match: {
          createdAt: { $gte: hoursAgo }
        }
      },
      {
        $group: {
          _id: '$hazardType',
          count: { $sum: 1 },
          avgSeverity: {
            $avg: {
              $switch: {
                branches: [
                  { case: { $eq: ['$severity', 'low'] }, then: 1 },
                  { case: { $eq: ['$severity', 'medium'] }, then: 2 },
                  { case: { $eq: ['$severity', 'high'] }, then: 3 },
                  { case: { $eq: ['$severity', 'critical'] }, then: 4 }
                ],
                default: 2
              }
            }
          }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Get social media distribution by hazard type
    const socialDistribution = await SocialPost.aggregate([
      {
        $match: {
          publishedAt: { $gte: hoursAgo },
          'aiAnalysis.isHazardRelated': true,
          isActive: true
        }
      },
      {
        $group: {
          _id: '$aiAnalysis.hazardType',
          count: { $sum: 1 },
          avgSentiment: {
            $avg: {
              $switch: {
                branches: [
                  { case: { $eq: ['$aiAnalysis.sentiment', 'positive'] }, then: 1 },
                  { case: { $eq: ['$aiAnalysis.sentiment', 'neutral'] }, then: 0 },
                  { case: { $eq: ['$aiAnalysis.sentiment', 'negative'] }, then: -1 },
                  { case: { $eq: ['$aiAnalysis.sentiment', 'panic'] }, then: -2 },
                  { case: { $eq: ['$aiAnalysis.sentiment', 'fear'] }, then: -1.5 }
                ],
                default: 0
              }
            }
          }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        timeframe,
        reports: reportDistribution,
        socialMedia: socialDistribution
      }
    });
  } catch (error) {
    console.error('Get hazard distribution error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching hazard distribution'
    });
  }
});

// @desc    Get timeline data
// @route   GET /api/dashboard/timeline
// @access  Private (Officials and Analysts)
router.get('/timeline', protect, authorize('official', 'analyst'), [
  query('timeframe').optional().isInt({ min: 1, max: 168 }).withMessage('Timeframe must be between 1 and 168 hours'),
  query('interval').optional().isIn(['hour', 'day']).withMessage('Interval must be hour or day')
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

    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const interval = req.query.interval || 'hour';
    const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);

    // Generate time intervals
    const intervals = [];
    const now = new Date();
    const intervalMs = interval === 'hour' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

    for (let i = 0; i < timeframe; i += interval === 'hour' ? 1 : 24) {
      const start = new Date(now.getTime() - (timeframe - i) * intervalMs);
      const end = new Date(start.getTime() + intervalMs);
      intervals.push({ start, end, label: start.toISOString() });
    }

    // Get report timeline
    const reportTimeline = await Report.aggregate([
      {
        $match: {
          createdAt: { $gte: hoursAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: interval === 'hour' ? '%Y-%m-%dT%H:00:00.000Z' : '%Y-%m-%dT00:00:00.000Z',
              date: '$createdAt'
            }
          },
          count: { $sum: 1 },
          critical: {
            $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] }
          },
          high: {
            $sum: { $cond: [{ $eq: ['$severity', 'high'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Get social media timeline
    const socialTimeline = await SocialPost.aggregate([
      {
        $match: {
          publishedAt: { $gte: hoursAgo },
          isActive: true
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: interval === 'hour' ? '%Y-%m-%dT%H:00:00.000Z' : '%Y-%m-%dT00:00:00.000Z',
              date: '$publishedAt'
            }
          },
          count: { $sum: 1 },
          hazardRelated: {
            $sum: { $cond: [{ $eq: ['$aiAnalysis.isHazardRelated', true] }, 1, 0] }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        timeframe,
        interval,
        reports: reportTimeline,
        socialMedia: socialTimeline
      }
    });
  } catch (error) {
    console.error('Get timeline error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching timeline data'
    });
  }
});

// @desc    Get map data for visualization
// @route   GET /api/dashboard/map-data
// @access  Private (Officials and Analysts)
router.get('/map-data', protect, authorize('official', 'analyst'), [
  query('bounds').optional().isString().withMessage('Bounds must be a string'),
  query('timeframe').optional().isInt({ min: 1, max: 168 }).withMessage('Timeframe must be between 1 and 168 hours')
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

    const timeframe = parseInt(req.query.timeframe) || 24; // hours
    const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);

    // Get reports with location data
    const reports = await Report.find({
      createdAt: { $gte: hoursAgo },
      'location.coordinates': { $exists: true, $ne: null }
    })
    .select('location hazardType severity status createdAt')
    .populate('userId', 'name role');

    // Get social media posts with location data
    const socialPosts = await SocialPost.find({
      publishedAt: { $gte: hoursAgo },
      'location.coordinates': { $exists: true, $ne: null },
      'aiAnalysis.isHazardRelated': true,
      isActive: true
    })
    .select('location platform aiAnalysis.hazardType aiAnalysis.sentiment publishedAt engagement');

    res.status(200).json({
      success: true,
      data: {
        timeframe,
        reports: reports.map(report => ({
          id: report._id,
          type: 'report',
          location: report.location,
          hazardType: report.hazardType,
          severity: report.severity,
          status: report.status,
          timestamp: report.createdAt,
          user: report.userId
        })),
        socialPosts: socialPosts.map(post => ({
          id: post._id,
          type: 'social',
          location: post.location,
          platform: post.platform,
          hazardType: post.aiAnalysis.hazardType,
          sentiment: post.aiAnalysis.sentiment,
          timestamp: post.publishedAt,
          engagement: post.engagement
        }))
      }
    });
  } catch (error) {
    console.error('Get map data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching map data'
    });
  }
});

// Helper function to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

module.exports = router;
