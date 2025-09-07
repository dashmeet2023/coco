import asyncio
from typing import Dict, Any, Optional
import logging
from textblob import TextBlob
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import re

logger = logging.getLogger(__name__)

class SentimentAnalyzer:
    """
    Sentiment analysis service for hazard-related content
    """
    
    def __init__(self):
        self.initialized = False
        self.vader_analyzer = None
        self.hazard_sentiment_keywords = {}
        
    async def initialize(self):
        """Initialize the sentiment analyzer"""
        try:
            self.vader_analyzer = SentimentIntensityAnalyzer()
            await self._load_hazard_sentiment_keywords()
            self.initialized = True
            logger.info("Sentiment analyzer initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize sentiment analyzer: {e}")
            raise
    
    def is_ready(self) -> bool:
        """Check if the service is ready"""
        return self.initialized and self.vader_analyzer is not None
    
    async def _load_hazard_sentiment_keywords(self):
        """Load hazard-specific sentiment keywords"""
        self.hazard_sentiment_keywords = {
            'panic': [
                'panic', 'panicking', 'terrified', 'scared', 'frightened',
                'alarm', 'alarming', 'emergency', 'urgent', 'help',
                'danger', 'dangerous', 'run', 'escape', 'evacuate',
                'disaster', 'catastrophe', 'crisis', 'chaos'
            ],
            'fear': [
                'afraid', 'worried', 'concerned', 'anxious', 'nervous',
                'fear', 'fearing', 'scared', 'worrisome', 'disturbing',
                'threat', 'threatening', 'risk', 'risky', 'uncertain'
            ],
            'awareness': [
                'aware', 'alert', 'warning', 'caution', 'notice',
                'information', 'update', 'report', 'situation',
                'condition', 'status', 'monitoring', 'watching'
            ],
            'positive': [
                'safe', 'safety', 'secure', 'protected', 'prepared',
                'ready', 'calm', 'peaceful', 'normal', 'fine',
                'good', 'better', 'improving', 'recovering'
            ],
            'negative': [
                'bad', 'terrible', 'awful', 'horrible', 'devastating',
                'destructive', 'damaging', 'harmful', 'severe',
                'extreme', 'critical', 'serious', 'worse'
            ]
        }
    
    async def analyze(self, text: str, language: str = 'en') -> Dict[str, Any]:
        """
        Analyze sentiment of the text with hazard-specific context
        """
        try:
            if not self.initialized:
                raise Exception("Sentiment analyzer not initialized")
            
            # Basic sentiment analysis using TextBlob
            blob = TextBlob(text)
            polarity = blob.sentiment.polarity  # -1 to 1
            subjectivity = blob.sentiment.subjectivity  # 0 to 1
            
            # VADER sentiment analysis
            vader_scores = self.vader_analyzer.polarity_scores(text)
            
            # Hazard-specific sentiment analysis
            hazard_sentiment = await self._analyze_hazard_sentiment(text)
            
            # Determine overall sentiment
            overall_sentiment = self._determine_overall_sentiment(
                polarity, vader_scores, hazard_sentiment
            )
            
            # Calculate confidence
            confidence = self._calculate_sentiment_confidence(
                polarity, vader_scores, hazard_sentiment
            )
            
            return {
                'sentiment': overall_sentiment,
                'confidence': round(confidence, 3),
                'polarity': round(polarity, 3),
                'subjectivity': round(subjectivity, 3),
                'vader_scores': {
                    'positive': round(vader_scores['pos'], 3),
                    'negative': round(vader_scores['neg'], 3),
                    'neutral': round(vader_scores['neu'], 3),
                    'compound': round(vader_scores['compound'], 3)
                },
                'hazard_sentiment': hazard_sentiment,
                'language': language
            }
            
        except Exception as e:
            logger.error(f"Sentiment analysis failed: {e}")
            return {
                'sentiment': 'neutral',
                'confidence': 0.0,
                'error': str(e)
            }
    
    async def _analyze_hazard_sentiment(self, text: str) -> Dict[str, Any]:
        """
        Analyze hazard-specific sentiment patterns
        """
        try:
            text_lower = text.lower()
            sentiment_scores = {}
            
            for sentiment_type, keywords in self.hazard_sentiment_keywords.items():
                score = 0
                matches = []
                
                for keyword in keywords:
                    if keyword.lower() in text_lower:
                        # Count occurrences
                        count = text_lower.count(keyword.lower())
                        score += count
                        matches.append(keyword)
                
                sentiment_scores[sentiment_type] = {
                    'score': score,
                    'matches': matches,
                    'intensity': min(score / 5, 1.0)  # Normalize to 0-1
                }
            
            # Determine dominant hazard sentiment
            if sentiment_scores:
                dominant_sentiment = max(sentiment_scores.items(), key=lambda x: x[1]['score'])
                if dominant_sentiment[1]['score'] > 0:
                    return {
                        'dominant': dominant_sentiment[0],
                        'intensity': dominant_sentiment[1]['intensity'],
                        'scores': sentiment_scores
                    }
            
            return {
                'dominant': 'neutral',
                'intensity': 0.0,
                'scores': sentiment_scores
            }
            
        except Exception as e:
            logger.error(f"Hazard sentiment analysis failed: {e}")
            return {
                'dominant': 'neutral',
                'intensity': 0.0,
                'scores': {},
                'error': str(e)
            }
    
    def _determine_overall_sentiment(self, polarity: float, vader_scores: Dict, hazard_sentiment: Dict) -> str:
        """
        Determine overall sentiment based on all analysis methods
        """
        try:
            # Get hazard sentiment
            hazard_dominant = hazard_sentiment.get('dominant', 'neutral')
            hazard_intensity = hazard_sentiment.get('intensity', 0.0)
            
            # If hazard sentiment is strong, prioritize it
            if hazard_intensity > 0.5:
                if hazard_dominant in ['panic', 'fear']:
                    return 'panic' if hazard_dominant == 'panic' else 'fear'
                elif hazard_dominant == 'awareness':
                    return 'awareness'
                elif hazard_dominant == 'positive':
                    return 'positive'
                elif hazard_dominant == 'negative':
                    return 'negative'
            
            # Use VADER compound score
            compound = vader_scores['compound']
            if compound >= 0.05:
                return 'positive'
            elif compound <= -0.05:
                return 'negative'
            else:
                return 'neutral'
                
        except Exception as e:
            logger.error(f"Failed to determine overall sentiment: {e}")
            return 'neutral'
    
    def _calculate_sentiment_confidence(self, polarity: float, vader_scores: Dict, hazard_sentiment: Dict) -> float:
        """
        Calculate confidence score for sentiment analysis
        """
        try:
            confidence = 0.0
            
            # Base confidence from polarity strength
            polarity_strength = abs(polarity)
            confidence += polarity_strength * 0.3
            
            # VADER confidence
            vader_confidence = max(vader_scores['pos'], vader_scores['neg'], vader_scores['neu'])
            confidence += vader_confidence * 0.4
            
            # Hazard sentiment confidence
            hazard_intensity = hazard_sentiment.get('intensity', 0.0)
            confidence += hazard_intensity * 0.3
            
            return min(confidence, 1.0)
            
        except Exception as e:
            logger.error(f"Failed to calculate sentiment confidence: {e}")
            return 0.5
    
    async def analyze_emotion(self, text: str) -> Dict[str, Any]:
        """
        Analyze emotional content of the text
        """
        try:
            if not self.initialized:
                raise Exception("Sentiment analyzer not initialized")
            
            # Emotion keywords
            emotion_keywords = {
                'joy': ['happy', 'joy', 'pleased', 'delighted', 'excited', 'cheerful'],
                'sadness': ['sad', 'sorrow', 'grief', 'depressed', 'melancholy', 'mourning'],
                'anger': ['angry', 'mad', 'furious', 'rage', 'irritated', 'annoyed'],
                'fear': ['afraid', 'scared', 'terrified', 'frightened', 'worried', 'anxious'],
                'surprise': ['surprised', 'shocked', 'amazed', 'astonished', 'startled'],
                'disgust': ['disgusted', 'revolted', 'repulsed', 'sickened', 'appalled']
            }
            
            text_lower = text.lower()
            emotion_scores = {}
            
            for emotion, keywords in emotion_keywords.items():
                score = 0
                for keyword in keywords:
                    if keyword in text_lower:
                        score += text_lower.count(keyword)
                
                emotion_scores[emotion] = score
            
            # Determine dominant emotion
            if emotion_scores:
                dominant_emotion = max(emotion_scores.items(), key=lambda x: x[1])
                if dominant_emotion[1] > 0:
                    return {
                        'emotion': dominant_emotion[0],
                        'intensity': min(dominant_emotion[1] / 3, 1.0),
                        'scores': emotion_scores
                    }
            
            return {
                'emotion': 'neutral',
                'intensity': 0.0,
                'scores': emotion_scores
            }
            
        except Exception as e:
            logger.error(f"Emotion analysis failed: {e}")
            return {
                'emotion': 'neutral',
                'intensity': 0.0,
                'error': str(e)
            }
