const mongoose = require('mongoose');

const socialPostSchema = new mongoose.Schema({
  platform: {
    type: String,
    required: [true, 'Platform is required'],
    enum: ['twitter', 'facebook', 'instagram', 'youtube', 'linkedin', 'reddit']
  },
  postId: {
    type: String,
    required: [true, 'Post ID is required'],
    unique: true
  },
  author: {
    id: String,
    username: String,
    displayName: String,
    profileImage: String,
    verified: Boolean,
    followersCount: Number
  },
  content: {
    text: {
      type: String,
      required: [true, 'Post content is required'],
      maxlength: [5000, 'Content cannot exceed 5000 characters']
    },
    language: {
      type: String,
      default: 'en'
    },
    hashtags: [String],
    mentions: [String],
    urls: [String]
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video', 'gif']
    },
    url: String,
    thumbnail: String,
    duration: Number,
    size: Number
  }],
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'
    },
    place: {
      name: String,
      fullName: String,
      country: String,
      countryCode: String,
      placeType: String
    }
  },
  engagement: {
    likes: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    retweets: { type: Number, default: 0 },
    views: { type: Number, default: 0 }
  },
  aiAnalysis: {
    hazardKeywords: [{
      keyword: String,
      confidence: Number,
      category: String // 'tsunami', 'cyclone', 'flood', etc.
    }],
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'panic', 'fear', 'awareness', 'concern']
    },
    sentimentScore: {
      type: Number,
      min: -1,
      max: 1
    },
    emotion: {
      type: String,
      enum: ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'neutral']
    },
    hazardType: {
      type: String,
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
    confidence: {
      type: Number,
      min: 0,
      max: 100
    },
    isHazardRelated: {
      type: Boolean,
      default: false
    },
    processedAt: {
      type: Date,
      default: Date.now
    },
    processingVersion: String
  },
  metadata: {
    originalUrl: String,
    sourceUrl: String,
    isRetweet: Boolean,
    isReply: Boolean,
    parentPostId: String,
    threadId: String,
    tags: [String],
    categories: [String]
  },
  collectionInfo: {
    collectedAt: {
      type: Date,
      default: Date.now
    },
    collectedBy: String, // API endpoint or service name
    collectionMethod: {
      type: String,
      enum: ['api', 'scraping', 'webhook', 'manual']
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isProcessed: {
    type: Boolean,
    default: false
  },
  isFlagged: {
    type: Boolean,
    default: false
  },
  flagReason: String,
  publishedAt: {
    type: Date,
    required: [true, 'Published date is required']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
socialPostSchema.index({ 'location.coordinates': '2dsphere' });
socialPostSchema.index({ platform: 1, publishedAt: -1 });
socialPostSchema.index({ 'aiAnalysis.isHazardRelated': 1, publishedAt: -1 });
socialPostSchema.index({ 'aiAnalysis.hazardType': 1, publishedAt: -1 });
socialPostSchema.index({ 'aiAnalysis.sentiment': 1, publishedAt: -1 });
socialPostSchema.index({ publishedAt: -1 });
socialPostSchema.index({ 'content.hashtags': 1 });
socialPostSchema.index({ 'author.username': 1 });

// Virtual for post age
socialPostSchema.virtual('age').get(function() {
  return Date.now() - this.publishedAt.getTime();
});

// Virtual for engagement rate
socialPostSchema.virtual('engagementRate').get(function() {
  const totalEngagement = this.engagement.likes + this.engagement.shares + 
                         this.engagement.comments + this.engagement.retweets;
  const followers = this.author.followersCount || 1;
  return (totalEngagement / followers) * 100;
});

// Virtual for hazard relevance score
socialPostSchema.virtual('hazardRelevanceScore').get(function() {
  if (!this.aiAnalysis.isHazardRelated) return 0;
  
  let score = this.aiAnalysis.confidence || 0;
  
  // Boost score for high engagement
  if (this.engagementRate > 5) score += 10;
  else if (this.engagementRate > 2) score += 5;
  
  // Boost score for recent posts
  const ageHours = this.age / (1000 * 60 * 60);
  if (ageHours < 1) score += 15;
  else if (ageHours < 6) score += 10;
  else if (ageHours < 24) score += 5;
  
  // Boost score for verified users
  if (this.author.verified) score += 5;
  
  // Boost score for high follower count
  if (this.author.followersCount > 10000) score += 5;
  else if (this.author.followersCount > 1000) score += 2;
  
  return Math.min(100, score);
});

// Instance method to update engagement
socialPostSchema.methods.updateEngagement = function(engagementData) {
  Object.keys(engagementData).forEach(key => {
    if (this.engagement[key] !== undefined) {
      this.engagement[key] = engagementData[key];
    }
  });
  this.collectionInfo.lastUpdated = new Date();
  return this.save();
};

// Instance method to flag post
socialPostSchema.methods.flag = function(reason) {
  this.isFlagged = true;
  this.flagReason = reason;
  return this.save();
};

// Static method to find hazard-related posts
socialPostSchema.statics.findHazardRelated = function(options = {}) {
  const query = {
    'aiAnalysis.isHazardRelated': true,
    isActive: true
  };
  
  if (options.hazardType) {
    query['aiAnalysis.hazardType'] = options.hazardType;
  }
  
  if (options.sentiment) {
    query['aiAnalysis.sentiment'] = options.sentiment;
  }
  
  if (options.platform) {
    query.platform = options.platform;
  }
  
  if (options.location) {
    query.location = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: options.location
        },
        $maxDistance: options.maxDistance || 50000
      }
    };
  }
  
  return this.find(query)
    .sort({ publishedAt: -1 })
    .limit(options.limit || 100);
};

// Static method to get sentiment analysis
socialPostSchema.statics.getSentimentAnalysis = function(timeframe = 24) {
  const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  return this.aggregate([
    {
      $match: {
        'aiAnalysis.isHazardRelated': true,
        publishedAt: { $gte: hoursAgo },
        isActive: true
      }
    },
    {
      $group: {
        _id: '$aiAnalysis.sentiment',
        count: { $sum: 1 },
        avgConfidence: { $avg: '$aiAnalysis.confidence' },
        avgEngagement: { $avg: { $add: ['$engagement.likes', '$engagement.shares', '$engagement.comments'] } }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

// Static method to get trending hazard keywords
socialPostSchema.statics.getTrendingKeywords = function(timeframe = 24, limit = 20) {
  const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  return this.aggregate([
    {
      $match: {
        'aiAnalysis.isHazardRelated': true,
        publishedAt: { $gte: hoursAgo },
        isActive: true
      }
    },
    {
      $unwind: '$aiAnalysis.hazardKeywords'
    },
    {
      $group: {
        _id: '$aiAnalysis.hazardKeywords.keyword',
        count: { $sum: 1 },
        avgConfidence: { $avg: '$aiAnalysis.hazardKeywords.confidence' },
        categories: { $addToSet: '$aiAnalysis.hazardKeywords.category' }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: limit
    }
  ]);
};

// Static method to get platform statistics
socialPostSchema.statics.getPlatformStats = function(timeframe = 24) {
  const hoursAgo = new Date(Date.now() - timeframe * 60 * 60 * 1000);
  
  return this.aggregate([
    {
      $match: {
        publishedAt: { $gte: hoursAgo },
        isActive: true
      }
    },
    {
      $group: {
        _id: '$platform',
        totalPosts: { $sum: 1 },
        hazardRelated: {
          $sum: { $cond: [{ $eq: ['$aiAnalysis.isHazardRelated', true] }, 1, 0] }
        },
        avgEngagement: {
          $avg: { $add: ['$engagement.likes', '$engagement.shares', '$engagement.comments'] }
        }
      }
    },
    {
      $sort: { totalPosts: -1 }
    }
  ]);
};

module.exports = mongoose.model('SocialPost', socialPostSchema);
