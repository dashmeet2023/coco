#!/bin/bash

# INCOIS Ocean Hazard Platform Setup Script
echo "🌊 Setting up INCOIS Ocean Hazard Platform..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.11+ first."
    exit 1
fi

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB is not installed. Please install MongoDB or use Docker."
fi

echo "✅ Prerequisites check completed."

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Install AI service dependencies
echo "📦 Installing AI service dependencies..."
cd ai-service
pip install -r requirements.txt
cd ..

# Create environment files
echo "⚙️  Creating environment files..."

# Backend .env
if [ ! -f backend/.env ]; then
    cp backend/env.example backend/.env
    echo "✅ Created backend/.env from template"
else
    echo "⚠️  backend/.env already exists"
fi

# Frontend .env
if [ ! -f frontend/.env ]; then
    cat > frontend/.env << EOF
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_GOOGLE_MAPS_KEY=your-google-maps-key
EOF
    echo "✅ Created frontend/.env"
else
    echo "⚠️  frontend/.env already exists"
fi

# AI Service .env
if [ ! -f ai-service/.env ]; then
    cat > ai-service/.env << EOF
PORT=8001
ENVIRONMENT=development
HUGGINGFACE_API_KEY=your-huggingface-key
EOF
    echo "✅ Created ai-service/.env"
else
    echo "⚠️  ai-service/.env already exists"
fi

# Create uploads directory
echo "📁 Creating uploads directory..."
mkdir -p backend/uploads
mkdir -p frontend/public/uploads

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p ai-service/logs

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Update environment files with your API keys:"
echo "   - backend/.env (MongoDB, JWT secret, API keys)"
echo "   - frontend/.env (Google Maps API key)"
echo "   - ai-service/.env (HuggingFace API key)"
echo ""
echo "2. Start MongoDB (if not using Docker):"
echo "   mongod --dbpath /path/to/your/db"
echo ""
echo "3. Start the development servers:"
echo "   npm run dev"
echo ""
echo "4. Or use Docker:"
echo "   docker-compose up -d"
echo ""
echo "🌐 Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:5000"
echo "   AI Service: http://localhost:8001"
echo ""
echo "📚 For more information, see README.md"
