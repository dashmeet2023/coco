@echo off
echo 🌊 Setting up INCOIS Ocean Hazard Platform...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python 3 is not installed. Please install Python 3.11+ first.
    pause
    exit /b 1
)

echo ✅ Prerequisites check completed.

REM Install root dependencies
echo 📦 Installing root dependencies...
npm install

REM Install backend dependencies
echo 📦 Installing backend dependencies...
cd backend
npm install
cd ..

REM Install frontend dependencies
echo 📦 Installing frontend dependencies...
cd frontend
npm install
cd ..

REM Install AI service dependencies
echo 📦 Installing AI service dependencies...
cd ai-service
pip install -r requirements.txt
cd ..

REM Create environment files
echo ⚙️ Creating environment files...

REM Backend .env
if not exist backend\.env (
    copy backend\env.example backend\.env
    echo ✅ Created backend\.env from template
) else (
    echo ⚠️ backend\.env already exists
)

REM Frontend .env
if not exist frontend\.env (
    echo REACT_APP_API_URL=http://localhost:5000/api > frontend\.env
    echo REACT_APP_GOOGLE_MAPS_KEY=your-google-maps-key >> frontend\.env
    echo ✅ Created frontend\.env
) else (
    echo ⚠️ frontend\.env already exists
)

REM AI Service .env
if not exist ai-service\.env (
    echo PORT=8001 > ai-service\.env
    echo ENVIRONMENT=development >> ai-service\.env
    echo HUGGINGFACE_API_KEY=your-huggingface-key >> ai-service\.env
    echo ✅ Created ai-service\.env
) else (
    echo ⚠️ ai-service\.env already exists
)

REM Create uploads directory
echo 📁 Creating uploads directory...
if not exist backend\uploads mkdir backend\uploads
if not exist frontend\public\uploads mkdir frontend\public\uploads

REM Create logs directory
echo 📁 Creating logs directory...
if not exist ai-service\logs mkdir ai-service\logs

echo.
echo 🎉 Setup completed successfully!
echo.
echo 📋 Next steps:
echo 1. Update environment files with your API keys:
echo    - backend\.env (MongoDB, JWT secret, API keys)
echo    - frontend\.env (Google Maps API key)
echo    - ai-service\.env (HuggingFace API key)
echo.
echo 2. Start MongoDB (if not using Docker):
echo    mongod --dbpath C:\path\to\your\db
echo.
echo 3. Start the development servers:
echo    npm run dev
echo.
echo 4. Or use Docker:
echo    docker-compose up -d
echo.
echo 🌐 Access the application:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:5000
echo    AI Service: http://localhost:8001
echo.
echo 📚 For more information, see README.md
pause
