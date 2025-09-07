from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uvicorn
import os
from dotenv import load_dotenv
import logging
from datetime import datetime
import asyncio
import json

# Import our analysis modules
from services.text_analyzer import TextAnalyzer
from services.sentiment_analyzer import SentimentAnalyzer
from services.hazard_detector import HazardDetector
from services.language_processor import LanguageProcessor

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="INCOIS AI Analysis Service",
    description="AI/NLP microservice for ocean hazard detection and sentiment analysis",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize analysis services
text_analyzer = TextAnalyzer()
sentiment_analyzer = SentimentAnalyzer()
hazard_detector = HazardDetector()
language_processor = LanguageProcessor()

# Pydantic models
class AnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000, description="Text to analyze")
    platform: Optional[str] = Field(None, description="Social media platform")
    language: Optional[str] = Field("auto", description="Language code or 'auto' for detection")
    include_keywords: bool = Field(True, description="Include hazard keyword extraction")
    include_sentiment: bool = Field(True, description="Include sentiment analysis")
    include_hazard_detection: bool = Field(True, description="Include hazard type detection")

class AnalysisResponse(BaseModel):
    success: bool
    data: Dict[str, Any]
    processing_time: float
    timestamp: datetime

class BatchAnalysisRequest(BaseModel):
    texts: List[str] = Field(..., min_items=1, max_items=100)
    platform: Optional[str] = Field(None)
    language: Optional[str] = Field("auto")

class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
    version: str
    services: Dict[str, str]

# Health check endpoint
@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    try:
        # Check if all services are working
        services_status = {
            "text_analyzer": "healthy" if text_analyzer.is_ready() else "unhealthy",
            "sentiment_analyzer": "healthy" if sentiment_analyzer.is_ready() else "unhealthy",
            "hazard_detector": "healthy" if hazard_detector.is_ready() else "unhealthy",
            "language_processor": "healthy" if language_processor.is_ready() else "unhealthy"
        }
        
        overall_status = "healthy" if all(status == "healthy" for status in services_status.values()) else "degraded"
        
        return HealthResponse(
            status=overall_status,
            timestamp=datetime.now(),
            version="1.0.0",
            services=services_status
        )
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Service unhealthy")

# Main analysis endpoint
@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_text(request: AnalysisRequest):
    """
    Analyze text for hazard detection, sentiment analysis, and keyword extraction
    """
    start_time = datetime.now()
    
    try:
        # Validate input
        if not request.text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        # Detect language if not specified
        detected_language = request.language
        if request.language == "auto":
            detected_language = await language_processor.detect_language(request.text)
        
        # Initialize result
        result = {
            "text": request.text,
            "platform": request.platform,
            "language": detected_language,
            "processed_at": datetime.now().isoformat()
        }
        
        # Hazard keyword extraction
        if request.include_keywords:
            try:
                keywords_result = await hazard_detector.extract_keywords(request.text, detected_language)
                result["hazard_keywords"] = keywords_result
            except Exception as e:
                logger.error(f"Keyword extraction failed: {e}")
                result["hazard_keywords"] = {"keywords": [], "error": str(e)}
        
        # Sentiment analysis
        if request.include_sentiment:
            try:
                sentiment_result = await sentiment_analyzer.analyze(request.text, detected_language)
                result["sentiment"] = sentiment_result
            except Exception as e:
                logger.error(f"Sentiment analysis failed: {e}")
                result["sentiment"] = {"sentiment": "neutral", "confidence": 0.0, "error": str(e)}
        
        # Hazard type detection
        if request.include_hazard_detection:
            try:
                hazard_result = await hazard_detector.detect_hazard_type(request.text, detected_language)
                result["hazard_detection"] = hazard_result
            except Exception as e:
                logger.error(f"Hazard detection failed: {e}")
                result["hazard_detection"] = {"hazard_type": "other", "confidence": 0.0, "error": str(e)}
        
        # Calculate overall hazard relevance
        hazard_relevance = calculate_hazard_relevance(result)
        result["hazard_relevance"] = hazard_relevance
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        return AnalysisResponse(
            success=True,
            data=result,
            processing_time=processing_time,
            timestamp=datetime.now()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

# Batch analysis endpoint
@app.post("/analyze/batch")
async def analyze_batch(request: BatchAnalysisRequest, background_tasks: BackgroundTasks):
    """
    Analyze multiple texts in batch
    """
    try:
        if len(request.texts) > 100:
            raise HTTPException(status_code=400, detail="Maximum 100 texts allowed per batch")
        
        results = []
        for i, text in enumerate(request.texts):
            try:
                analysis_request = AnalysisRequest(
                    text=text,
                    platform=request.platform,
                    language=request.language
                )
                result = await analyze_text(analysis_request)
                results.append({
                    "index": i,
                    "success": True,
                    "data": result.data
                })
            except Exception as e:
                results.append({
                    "index": i,
                    "success": False,
                    "error": str(e)
                })
        
        return {
            "success": True,
            "total_texts": len(request.texts),
            "successful_analyses": len([r for r in results if r["success"]]),
            "failed_analyses": len([r for r in results if not r["success"]]),
            "results": results,
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Batch analysis failed: {e}")
        raise HTTPException(status_code=500, detail=f"Batch analysis failed: {str(e)}")

# Hazard keywords endpoint
@app.get("/keywords")
async def get_hazard_keywords(language: str = "en"):
    """
    Get available hazard keywords for a specific language
    """
    try:
        keywords = await hazard_detector.get_keywords_by_language(language)
        return {
            "success": True,
            "language": language,
            "keywords": keywords,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Failed to get keywords: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get keywords: {str(e)}")

# Sentiment analysis only endpoint
@app.post("/sentiment")
async def analyze_sentiment_only(request: AnalysisRequest):
    """
    Perform only sentiment analysis on the text
    """
    try:
        detected_language = request.language
        if request.language == "auto":
            detected_language = await language_processor.detect_language(request.text)
        
        sentiment_result = await sentiment_analyzer.analyze(request.text, detected_language)
        
        return {
            "success": True,
            "data": {
                "text": request.text,
                "language": detected_language,
                "sentiment": sentiment_result,
                "processed_at": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Sentiment analysis failed: {e}")
        raise HTTPException(status_code=500, detail=f"Sentiment analysis failed: {str(e)}")

# Hazard detection only endpoint
@app.post("/hazard-detection")
async def detect_hazard_only(request: AnalysisRequest):
    """
    Perform only hazard detection on the text
    """
    try:
        detected_language = request.language
        if request.language == "auto":
            detected_language = await language_processor.detect_language(request.text)
        
        hazard_result = await hazard_detector.detect_hazard_type(request.text, detected_language)
        keywords_result = await hazard_detector.extract_keywords(request.text, detected_language)
        
        return {
            "success": True,
            "data": {
                "text": request.text,
                "language": detected_language,
                "hazard_detection": hazard_result,
                "hazard_keywords": keywords_result,
                "processed_at": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Hazard detection failed: {e}")
        raise HTTPException(status_code=500, detail=f"Hazard detection failed: {str(e)}")

# Language detection endpoint
@app.post("/detect-language")
async def detect_language(request: AnalysisRequest):
    """
    Detect the language of the text
    """
    try:
        detected_language = await language_processor.detect_language(request.text)
        confidence = await language_processor.get_language_confidence(request.text, detected_language)
        
        return {
            "success": True,
            "data": {
                "text": request.text,
                "detected_language": detected_language,
                "confidence": confidence,
                "processed_at": datetime.now().isoformat()
            },
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Language detection failed: {e}")
        raise HTTPException(status_code=500, detail=f"Language detection failed: {str(e)}")

# Utility function to calculate overall hazard relevance
def calculate_hazard_relevance(analysis_result: Dict[str, Any]) -> Dict[str, Any]:
    """
    Calculate overall hazard relevance score based on all analysis results
    """
    try:
        score = 0.0
        confidence = 0.0
        factors = []
        
        # Factor 1: Hazard keywords presence
        if "hazard_keywords" in analysis_result and "keywords" in analysis_result["hazard_keywords"]:
            keyword_count = len(analysis_result["hazard_keywords"]["keywords"])
            if keyword_count > 0:
                score += min(keyword_count * 0.2, 1.0)
                factors.append(f"hazard_keywords: {keyword_count}")
        
        # Factor 2: Hazard type detection confidence
        if "hazard_detection" in analysis_result and "confidence" in analysis_result["hazard_detection"]:
            hazard_confidence = analysis_result["hazard_detection"]["confidence"]
            if hazard_confidence > 0.5:
                score += hazard_confidence * 0.4
                factors.append(f"hazard_detection: {hazard_confidence:.2f}")
        
        # Factor 3: Sentiment analysis (negative sentiment increases relevance)
        if "sentiment" in analysis_result:
            sentiment = analysis_result["sentiment"]
            if "sentiment" in sentiment:
                if sentiment["sentiment"] in ["panic", "fear", "negative"]:
                    score += 0.3
                    factors.append(f"negative_sentiment: {sentiment['sentiment']}")
                elif sentiment["sentiment"] == "awareness":
                    score += 0.2
                    factors.append(f"awareness_sentiment: {sentiment['sentiment']}")
        
        # Normalize score to 0-1 range
        score = min(score, 1.0)
        
        # Calculate overall confidence
        confidence = min(score * 1.2, 1.0)
        
        # Determine if hazard-related
        is_hazard_related = score > 0.3
        
        return {
            "score": round(score, 3),
            "confidence": round(confidence, 3),
            "is_hazard_related": is_hazard_related,
            "factors": factors,
            "level": "high" if score > 0.7 else "medium" if score > 0.4 else "low"
        }
        
    except Exception as e:
        logger.error(f"Failed to calculate hazard relevance: {e}")
        return {
            "score": 0.0,
            "confidence": 0.0,
            "is_hazard_related": False,
            "factors": [],
            "level": "low",
            "error": str(e)
        }

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    logger.info("Starting INCOIS AI Analysis Service...")
    
    try:
        # Initialize all services
        await text_analyzer.initialize()
        await sentiment_analyzer.initialize()
        await hazard_detector.initialize()
        await language_processor.initialize()
        
        logger.info("All services initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize services: {e}")
        raise

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down INCOIS AI Analysis Service...")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8001))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=os.getenv("ENVIRONMENT", "development") == "development",
        log_level="info"
    )
