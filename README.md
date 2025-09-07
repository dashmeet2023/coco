# INCOIS Ocean Hazard Reporting and Social Media Analytics Platform

A comprehensive web platform for ocean hazard reporting, social media analytics, and real-time monitoring. Built with modern technologies to provide a scalable, multilingual solution for coastal communities.

## 🌊 Features

- **Role-based Authentication**: Citizen, Official, and Analyst roles with granular permissions
- **Hazard Reporting**: Text, photo, video submissions with GPS geolocation
- **Social Media Integration**: Twitter, Facebook, YouTube API integration with real-time monitoring
- **AI/NLP Analysis**: Advanced sentiment analysis and hazard detection using machine learning
- **Interactive Dashboard**: Real-time map visualization with hazard hotspots
- **Multilingual Support**: English, Hindi, and Tamil with RTL support
- **Real-time Updates**: WebSocket-based live notifications and updates
- **Mobile Responsive**: Optimized for mobile devices and tablets

## 🏗️ Architecture

```
incois-ocean-hazard-platform/
├── frontend/          # React.js + TailwindCSS + Leaflet.js
├── backend/           # Node.js + Express.js + MongoDB + Socket.IO
├── ai-service/        # Python FastAPI + HuggingFace + Transformers
├── scripts/           # Setup and deployment scripts
├── docker-compose.yml # Docker orchestration
└── docs/             # Documentation
```

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)

**Windows:**
```bash
scripts\setup.bat
```

**Linux/macOS:**
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### Option 2: Manual Setup

1. **Install Dependencies**
   ```bash
   npm run install-all
   ```

2. **Environment Setup**
   - Copy `backend/env.example` to `backend/.env`
   - Create `frontend/.env` with API URLs
   - Create `ai-service/.env` with AI service configuration

3. **Start Development Servers**
   ```bash
   # Start all services
   npm run dev
   
   # Or start individually
   npm run server    # Backend (port 5000)
   npm run client    # Frontend (port 3000)
   npm run ai-service # AI service (port 8001)
   ```

### Option 3: Docker Setup

```bash
# Start all services with Docker
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🔧 Tech Stack

- **Frontend**: React.js, TailwindCSS, Leaflet.js
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **AI Service**: Python, FastAPI, HuggingFace Transformers
- **Authentication**: JWT
- **Maps**: Google Maps API / Leaflet.js
- **Social APIs**: Twitter, Facebook, YouTube

## 📱 User Roles

- **Citizen**: Submit hazard reports with media and location
- **Official**: Validate and manage reports
- **Analyst**: View analytics dashboard and social media insights

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Reports
- `POST /api/reports` - Submit hazard report
- `GET /api/reports` - Get reports with filters
- `PUT /api/reports/:id` - Update report status

### Social Media
- `GET /api/social/posts` - Get social media posts
- `POST /api/social/analyze` - Analyze social media content

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/hotspots` - Get hazard hotspots

## 🤖 AI/NLP Service

The Python microservice provides:
- Hazard keyword detection
- Sentiment analysis (panic, fear, awareness)
- Keyword frequency analysis
- Content classification

## 🌍 Multilingual Support

Currently supports:
- English (default)
- Hindi (हिंदी)
- Tamil (தமிழ்)

## 📊 Database Schema

### Users
```javascript
{
  name: String,
  email: String,
  passwordHash: String,
  role: String, // 'citizen', 'official', 'analyst'
  language: String,
  createdAt: Date
}
```

### Reports
```javascript
{
  userId: ObjectId,
  text: String,
  mediaUrls: [String],
  location: {
    lat: Number,
    lng: Number,
    address: String
  },
  hazardType: String,
  status: String, // 'pending', 'validated', 'rejected'
  timestamp: Date
}
```

### SocialPosts
```javascript
{
  platform: String, // 'twitter', 'facebook', 'youtube'
  postId: String,
  content: String,
  sentiment: String,
  hazardType: String,
  location: Object,
  timestamp: Date
}
```

## 🔐 Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/incois-hazard
JWT_SECRET=your-jwt-secret
GOOGLE_MAPS_API_KEY=your-google-maps-key
TWITTER_API_KEY=your-twitter-key
FACEBOOK_APP_ID=your-facebook-id
YOUTUBE_API_KEY=your-youtube-key
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_GOOGLE_MAPS_KEY=your-google-maps-key
```

### AI Service (.env)
```
HUGGINGFACE_API_KEY=your-huggingface-key
```

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

### AI Service Tests
```bash
cd ai-service
python -m pytest
```

## 🚀 Deployment

### Production Deployment

1. **Environment Configuration**
   ```bash
   # Set production environment variables
   export NODE_ENV=production
   export MONGODB_URI=mongodb://your-production-db
   export JWT_SECRET=your-production-secret
   ```

2. **Build Applications**
   ```bash
   # Build frontend
   cd frontend && npm run build
   
   # Build backend (if needed)
   cd backend && npm run build
   ```

3. **Docker Production**
   ```bash
   # Build and deploy with Docker
   docker-compose -f docker-compose.prod.yml up -d
   ```

### Environment Variables

#### Backend (.env)
```env
# Database
MONGODB_URI=mongodb://localhost:27017/incois-hazard
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d

# API Keys
GOOGLE_MAPS_API_KEY=your-google-maps-key
TWITTER_API_KEY=your-twitter-key
FACEBOOK_APP_ID=your-facebook-id
YOUTUBE_API_KEY=your-youtube-key

# AI Service
AI_SERVICE_URL=http://localhost:8001

# Server
PORT=5000
NODE_ENV=development
```

#### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_GOOGLE_MAPS_KEY=your-google-maps-key
```

#### AI Service (.env)
```env
PORT=8001
ENVIRONMENT=development
HUGGINGFACE_API_KEY=your-huggingface-key
```

## 🔒 Security

- JWT-based authentication with secure token handling
- Role-based access control (RBAC)
- Input validation and sanitization
- Rate limiting on API endpoints
- CORS configuration for cross-origin requests
- Helmet.js for security headers
- Environment variable protection

## 📊 Monitoring & Logging

- Health check endpoints for all services
- Structured logging with Winston
- Error tracking and reporting
- Performance monitoring
- Real-time metrics dashboard

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow ESLint and Prettier configurations
- Write tests for new features
- Update documentation for API changes
- Follow conventional commit messages
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- INCOIS (Indian National Centre for Ocean Information Services)
- Coastal community members and stakeholders
- Open source contributors and libraries
- Government of India for supporting ocean research

## 📞 Support

For support and questions:
- 📧 Email: support@incois.gov.in
- 📱 Phone: +91-XXX-XXXXXXX
- 🌐 Website: https://incois.gov.in
- 📚 Documentation: [Wiki](https://github.com/incois/ocean-hazard-platform/wiki)

## 🔄 Changelog

### v1.0.0 (Current)
- Initial release with core functionality
- User authentication and role management
- Hazard reporting system
- Social media integration
- AI-powered analysis
- Multilingual support
- Real-time dashboard

### Roadmap
- [ ] Mobile app (React Native)
- [ ] Advanced analytics and ML models
- [ ] Integration with weather APIs
- [ ] Automated alert system
- [ ] Community features
- [ ] API for third-party integrations
