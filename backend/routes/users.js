const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Report = require('../models/Report');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all users (for officials and analysts)
// @route   GET /api/users
// @access  Private (Officials and Analysts)
router.get('/', protect, authorize('official', 'analyst'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('role').optional().isIn(['citizen', 'official', 'analyst']),
  query('isActive').optional().isBoolean(),
  query('sortBy').optional().isIn(['name', 'email', 'createdAt', 'lastLogin']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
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
    let query = {};
    
    if (req.query.role) query.role = req.query.role;
    if (req.query.isActive !== undefined) query.isActive = req.query.isActive === 'true';

    // Search by name or email
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Sort options
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };

    const users = await User.find(query)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching users'
    });
  }
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    // Users can only view their own profile unless they're officials/analysts
    if (req.user.role === 'citizen' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this user profile'
      });
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user'
    });
  }
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
router.put('/:id', protect, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .isMobilePhone()
    .withMessage('Please provide a valid phone number'),
  body('language')
    .optional()
    .isIn(['en', 'hi', 'ta'])
    .withMessage('Invalid language code'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  body('role')
    .optional()
    .isIn(['citizen', 'official', 'analyst'])
    .withMessage('Invalid role')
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

    // Check authorization
    if (req.user.role === 'citizen' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this user'
      });
    }

    // Only officials and analysts can change roles and active status
    if (req.user.role === 'citizen' && (req.body.role || req.body.isActive !== undefined)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to change role or active status'
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const updateFields = {};
    const allowedFields = ['name', 'phone', 'language'];

    // Citizens can only update basic fields
    if (req.user.role === 'citizen') {
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updateFields[field] = req.body[field];
        }
      });
    } else {
      // Officials and analysts can update more fields
      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined) {
          updateFields[key] = req.body[key];
        }
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating user'
    });
  }
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Officials and Analysts only)
router.delete('/:id', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deletion of the last admin user
    if (user.role === 'official' || user.role === 'analyst') {
      const adminCount = await User.countDocuments({
        role: { $in: ['official', 'analyst'] },
        isActive: true
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last admin user'
        });
      }
    }

    // Soft delete - deactivate user instead of hard delete
    user.isActive = false;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'User deactivated successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting user'
    });
  }
});

// @desc    Get user statistics
// @route   GET /api/users/:id/stats
// @access  Private
router.get('/:id/stats', protect, async (req, res) => {
  try {
    // Users can only view their own stats unless they're officials/analysts
    if (req.user.role === 'citizen' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this user statistics'
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's reports
    const userReports = await Report.find({ userId: req.params.id });
    
    const stats = {
      totalReports: userReports.length,
      reportsByStatus: {
        pending: userReports.filter(r => r.status === 'pending').length,
        validated: userReports.filter(r => r.status === 'validated').length,
        rejected: userReports.filter(r => r.status === 'rejected').length,
        resolved: userReports.filter(r => r.status === 'resolved').length
      },
      reportsByHazardType: userReports.reduce((acc, report) => {
        acc[report.hazardType] = (acc[report.hazardType] || 0) + 1;
        return acc;
      }, {}),
      reportsBySeverity: {
        low: userReports.filter(r => r.severity === 'low').length,
        medium: userReports.filter(r => r.severity === 'medium').length,
        high: userReports.filter(r => r.severity === 'high').length,
        critical: userReports.filter(r => r.severity === 'critical').length
      },
      recentActivity: {
        lastReportDate: user.stats.lastReportDate,
        accountCreated: user.createdAt,
        lastLogin: user.lastLogin
      }
    };

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user statistics'
    });
  }
});

// @desc    Get user's reports
// @route   GET /api/users/:id/reports
// @access  Private
router.get('/:id/reports', protect, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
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

    // Users can only view their own reports unless they're officials/analysts
    if (req.user.role === 'citizen' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this user reports'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const reports = await Report.find({ userId: req.params.id })
      .populate('validation.validatedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Report.countDocuments({ userId: req.params.id });

    res.status(200).json({
      success: true,
      count: reports.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: reports
    });
  } catch (error) {
    console.error('Get user reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user reports'
    });
  }
});

// @desc    Get users by role
// @route   GET /api/users/role/:role
// @access  Private (Officials and Analysts)
router.get('/role/:role', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const { role } = req.params;

    if (!['citizen', 'official', 'analyst'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified'
      });
    }

    const users = await User.findByRole(role);

    res.status(200).json({
      success: true,
      count: users.length,
      data: users.map(user => user.getPublicProfile())
    });
  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching users by role'
    });
  }
});

// @desc    Get nearby users
// @route   GET /api/users/nearby
// @access  Private (Officials and Analysts)
router.get('/nearby', protect, authorize('official', 'analyst'), [
  query('lat').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  query('lng').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  query('maxDistance').optional().isInt({ min: 1000, max: 100000 }).withMessage('Max distance must be between 1000 and 100000 meters')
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

    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const maxDistance = parseInt(req.query.maxDistance) || 10000;

    const users = await User.findNearby([lng, lat], maxDistance);

    res.status(200).json({
      success: true,
      count: users.length,
      data: users.map(user => user.getPublicProfile())
    });
  } catch (error) {
    console.error('Get nearby users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching nearby users'
    });
  }
});

module.exports = router;
