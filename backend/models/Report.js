const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  title: {
    type: String,
    required: [true, 'Report title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Report description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  hazardType: {
    type: String,
    required: [true, 'Hazard type is required'],
    enum: [
      'tsunami',
      'cyclone',
      'flood',
      'storm_surge',
      'high_waves',
      'coastal_erosion',
      'oil_spill',
      'marine_pollution',
      'severe_weather',
      'other'
    ]
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'Location coordinates are required'],
      index: '2dsphere'
    },
    address: {
      type: String,
      required: [true, 'Location address is required']
    },
    city: String,
    state: String,
    country: {
      type: String,
      default: 'India'
    },
    accuracy: Number, // GPS accuracy in meters
    altitude: Number,
    heading: Number,
    speed: Number
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video', 'audio'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    filename: String,
    originalName: String,
    size: Number,
    mimeType: String,
    thumbnail: String, // For videos
    duration: Number, // For videos/audio
    caption: String
  }],
  status: {
    type: String,
    enum: ['pending', 'under_review', 'validated', 'rejected', 'resolved'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  weather: {
    temperature: Number,
    humidity: Number,
    windSpeed: Number,
    windDirection: Number,
    pressure: Number,
    visibility: Number,
    conditions: String
  },
  validation: {
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    validatedAt: Date,
    validationNotes: String,
    confidence: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  aiAnalysis: {
    hazardKeywords: [String],
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'panic', 'fear', 'awareness']
    },
    confidence: Number,
    processedAt: Date
  },
  socialMedia: {
    sharedOn: [{
      platform: String,
      postId: String,
      url: String,
      sharedAt: Date
    }]
  },
  statistics: {
    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 }
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  reportedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: Date,
  notes: [{
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    content: String,
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
reportSchema.index({ 'location.coordinates': '2dsphere' });
reportSchema.index({ userId: 1, createdAt: -1 });
reportSchema.index({ status: 1, priority: 1 });
reportSchema.index({ hazardType: 1, createdAt: -1 });
reportSchema.index({ createdAt: -1 });

// Virtual for report age
reportSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Virtual for report urgency score
reportSchema.virtual('urgencyScore').get(function() {
  let score = 0;
  
  // Base score by severity
  const severityScores = { low: 1, medium: 2, high: 3, critical: 4 };
  score += severityScores[this.severity] || 2;
  
  // Age factor (newer reports are more urgent)
  const ageHours = this.age / (1000 * 60 * 60);
  if (ageHours < 1) score += 2;
  else if (ageHours < 6) score += 1;
  else if (ageHours > 24) score -= 1;
  
  // Media factor
  if (this.media && this.media.length > 0) score += 1;
  
  // Location accuracy factor
  if (this.location.accuracy && this.location.accuracy < 100) score += 1;
  
  return Math.max(0, Math.min(10, score));
});

// Instance method to update statistics
reportSchema.methods.updateStats = function(statType, increment = 1) {
  if (this.statistics[statType] !== undefined) {
    this.statistics[statType] += increment;
    return this.save();
  }
  return Promise.reject(new Error(`Invalid stat type: ${statType}`));
};

// Instance method to add note
reportSchema.methods.addNote = function(userId, content) {
  this.notes.push({
    addedBy: userId,
    content: content
  });
  return this.save();
};

// Static method to find reports by location
reportSchema.statics.findByLocation = function(coordinates, maxDistance = 10000) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: coordinates
        },
        $maxDistance: maxDistance
      }
    },
    isPublic: true
  }).populate('userId', 'name role');
};

// Static method to find reports by hazard type
reportSchema.statics.findByHazardType = function(hazardType, limit = 50) {
  return this.find({ 
    hazardType,
    isPublic: true 
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('userId', 'name role');
};

// Static method to get dashboard statistics
reportSchema.statics.getDashboardStats = function() {
  return this.aggregate([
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
};

module.exports = mongoose.model('Report', reportSchema);
