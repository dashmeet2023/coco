const express = require('express');
const { body, validationResult, query } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Report = require('../models/Report');
const User = require('../models/User');
const { protect, authorize, checkResourceAccess } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Check file type
  if (file.mimetype.startsWith('image/') || 
      file.mimetype.startsWith('video/') || 
      file.mimetype.startsWith('audio/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image, video, and audio files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
  },
  fileFilter: fileFilter
});

// @desc    Get all reports
// @route   GET /api/reports
// @access  Private (Officials and Analysts can see all, Citizens see their own)
router.get('/', protect, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('status').optional().isIn(['pending', 'under_review', 'validated', 'rejected', 'resolved']),
  query('hazardType').optional().isIn(['tsunami', 'cyclone', 'flood', 'storm_surge', 'high_waves', 'coastal_erosion', 'oil_spill', 'marine_pollution', 'severe_weather', 'other']),
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  query('sortBy').optional().isIn(['createdAt', 'updatedAt', 'severity', 'priority']),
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

    // Build query based on user role
    let query = {};
    
    if (req.user.role === 'citizen') {
      query.userId = req.user._id;
    }

    // Add filters
    if (req.query.status) query.status = req.query.status;
    if (req.query.hazardType) query.hazardType = req.query.hazardType;
    if (req.query.severity) query.severity = req.query.severity;

    // Location-based filtering
    if (req.query.lat && req.query.lng && req.query.radius) {
      const lat = parseFloat(req.query.lat);
      const lng = parseFloat(req.query.lng);
      const radius = parseInt(req.query.radius) || 10000; // meters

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
      query.createdAt = {};
      if (req.query.startDate) {
        query.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.createdAt.$lte = new Date(req.query.endDate);
      }
    }

    // Sort options
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };

    const reports = await Report.find(query)
      .populate('userId', 'name email role')
      .populate('validation.validatedBy', 'name role')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Report.countDocuments(query);

    res.status(200).json({
      success: true,
      count: reports.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: reports
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching reports'
    });
  }
});

// @desc    Get single report
// @route   GET /api/reports/:id
// @access  Private
router.get('/:id', protect, checkResourceAccess('report'), async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('userId', 'name email role')
      .populate('validation.validatedBy', 'name role')
      .populate('notes.addedBy', 'name role');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Update view count
    await report.updateStats('views');

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching report'
    });
  }
});

// @desc    Create new report
// @route   POST /api/reports
// @access  Private (Citizens and Officials)
router.post('/', protect, authorize('citizen', 'official'), upload.array('media', 10), [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('hazardType')
    .isIn(['tsunami', 'cyclone', 'flood', 'storm_surge', 'high_waves', 'coastal_erosion', 'oil_spill', 'marine_pollution', 'severe_weather', 'other'])
    .withMessage('Invalid hazard type'),
  body('severity')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid severity level'),
  body('location.lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid latitude'),
  body('location.lng')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid longitude'),
  body('location.address')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Address must be between 5 and 500 characters')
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

    const {
      title,
      description,
      hazardType,
      severity = 'medium',
      location,
      tags,
      weather,
      isAnonymous = false
    } = req.body;

    // Process uploaded files
    const mediaFiles = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        mediaFiles.push({
          type: file.mimetype.startsWith('image/') ? 'image' : 
                file.mimetype.startsWith('video/') ? 'video' : 'audio',
          url: `/uploads/${file.filename}`,
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          mimeType: file.mimetype
        });
      });
    }

    // Create report
    const report = await Report.create({
      userId: req.user._id,
      title,
      description,
      hazardType,
      severity,
      location: {
        type: 'Point',
        coordinates: [parseFloat(location.lng), parseFloat(location.lat)],
        address: location.address,
        city: location.city,
        state: location.state,
        country: location.country || 'India',
        accuracy: location.accuracy,
        altitude: location.altitude,
        heading: location.heading,
        speed: location.speed
      },
      media: mediaFiles,
      tags: tags ? tags.split(',').map(tag => tag.trim().toLowerCase()) : [],
      weather: weather ? JSON.parse(weather) : undefined,
      isAnonymous
    });

    // Update user statistics
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.reportsSubmitted': 1 },
      'stats.lastReportDate': new Date()
    });

    // Emit real-time update
    if (req.io) {
      req.io.emit('new-report', {
        reportId: report._id,
        hazardType: report.hazardType,
        severity: report.severity,
        location: report.location,
        timestamp: report.createdAt
      });
    }

    // Populate the created report
    const populatedReport = await Report.findById(report._id)
      .populate('userId', 'name email role');

    res.status(201).json({
      success: true,
      data: populatedReport
    });
  } catch (error) {
    console.error('Create report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating report'
    });
  }
});

// @desc    Update report
// @route   PUT /api/reports/:id
// @access  Private
router.put('/:id', protect, checkResourceAccess('report'), [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('status')
    .optional()
    .isIn(['pending', 'under_review', 'validated', 'rejected', 'resolved'])
    .withMessage('Invalid status'),
  body('priority')
    .optional()
    .isIn(['low', 'normal', 'high', 'urgent'])
    .withMessage('Invalid priority')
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

    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Check if user can update this report
    if (req.user.role === 'citizen' && report.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this report'
      });
    }

    // Only allow certain fields to be updated by citizens
    const allowedFields = ['title', 'description', 'tags'];
    const updateFields = {};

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

      // Handle validation updates
      if (req.body.status && ['validated', 'rejected'].includes(req.body.status)) {
        updateFields['validation.validatedBy'] = req.user._id;
        updateFields['validation.validatedAt'] = new Date();
        updateFields['validation.validationNotes'] = req.body.validationNotes;
        updateFields['validation.confidence'] = req.body.confidence;
      }
    }

    const updatedReport = await Report.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('userId', 'name email role')
     .populate('validation.validatedBy', 'name role');

    // Emit real-time update
    if (req.io) {
      req.io.emit('report-updated', {
        reportId: updatedReport._id,
        status: updatedReport.status,
        updatedBy: req.user._id,
        timestamp: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: updatedReport
    });
  } catch (error) {
    console.error('Update report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating report'
    });
  }
});

// @desc    Delete report
// @route   DELETE /api/reports/:id
// @access  Private
router.delete('/:id', protect, checkResourceAccess('report'), async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Check if user can delete this report
    if (req.user.role === 'citizen' && report.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this report'
      });
    }

    // Delete associated media files
    if (report.media && report.media.length > 0) {
      report.media.forEach(media => {
        const filePath = path.join(process.env.UPLOAD_PATH || './uploads', media.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    await Report.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Report deleted successfully'
    });
  } catch (error) {
    console.error('Delete report error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting report'
    });
  }
});

// @desc    Add note to report
// @route   POST /api/reports/:id/notes
// @access  Private (Officials and Analysts)
router.post('/:id/notes', protect, authorize('official', 'analyst'), [
  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Note content must be between 1 and 1000 characters')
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

    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    await report.addNote(req.user._id, req.body.content);

    const updatedReport = await Report.findById(req.params.id)
      .populate('notes.addedBy', 'name role');

    res.status(200).json({
      success: true,
      data: updatedReport.notes
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding note'
    });
  }
});

// @desc    Get report statistics
// @route   GET /api/reports/stats/overview
// @access  Private (Officials and Analysts)
router.get('/stats/overview', protect, authorize('official', 'analyst'), async (req, res) => {
  try {
    const stats = await Report.getDashboardStats();
    
    res.status(200).json({
      success: true,
      data: stats[0] || {
        totalReports: 0,
        pendingReports: 0,
        validatedReports: 0,
        criticalReports: 0,
        avgUrgencyScore: 0
      }
    });
  } catch (error) {
    console.error('Get report stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching report statistics'
    });
  }
});

module.exports = router;
