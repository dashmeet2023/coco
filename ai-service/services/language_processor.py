import asyncio
from typing import Dict, Any, Optional
import logging
from langdetect import detect, DetectorFactory
from langdetect.lang_detect_exception import LangDetectException
import re

logger = logging.getLogger(__name__)

class LanguageProcessor:
    """
    Language detection and processing service
    """
    
    def __init__(self):
        self.initialized = False
        self.supported_languages = {
            'en': 'English',
            'hi': 'Hindi',
            'ta': 'Tamil',
            'te': 'Telugu',
            'bn': 'Bengali',
            'gu': 'Gujarati',
            'kn': 'Kannada',
            'ml': 'Malayalam',
            'mr': 'Marathi',
            'pa': 'Punjabi',
            'or': 'Odia',
            'as': 'Assamese'
        }
        
        # Language-specific patterns
        self.language_patterns = {
            'hi': r'[\u0900-\u097F]',  # Devanagari script
            'ta': r'[\u0B80-\u0BFF]',  # Tamil script
            'te': r'[\u0C00-\u0C7F]',  # Telugu script
            'bn': r'[\u0980-\u09FF]',  # Bengali script
            'gu': r'[\u0A80-\u0AFF]',  # Gujarati script
            'kn': r'[\u0C80-\u0CFF]',  # Kannada script
            'ml': r'[\u0D00-\u0D7F]',  # Malayalam script
            'mr': r'[\u0900-\u097F]',  # Devanagari script (same as Hindi)
            'pa': r'[\u0A00-\u0A7F]',  # Gurmukhi script
            'or': r'[\u0B00-\u0B7F]',  # Oriya script
            'as': r'[\u0980-\u09FF]'   # Bengali script (same as Bengali)
        }
    
    async def initialize(self):
        """Initialize the language processor"""
        try:
            # Set seed for consistent results
            DetectorFactory.seed = 0
            self.initialized = True
            logger.info("Language processor initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize language processor: {e}")
            raise
    
    def is_ready(self) -> bool:
        """Check if the service is ready"""
        return self.initialized
    
    async def detect_language(self, text: str) -> str:
        """
        Detect the language of the given text
        """
        try:
            if not self.initialized:
                raise Exception("Language processor not initialized")
            
            if not text or not text.strip():
                return 'en'  # Default to English for empty text
            
            # Clean text for better detection
            cleaned_text = self._clean_text_for_detection(text)
            
            if len(cleaned_text) < 3:
                return 'en'  # Default to English for very short text
            
            # First, try script-based detection for Indian languages
            script_detected = self._detect_by_script(cleaned_text)
            if script_detected:
                return script_detected
            
            # Use langdetect for other languages
            try:
                detected_lang = detect(cleaned_text)
                
                # Map detected language to our supported languages
                if detected_lang in self.supported_languages:
                    return detected_lang
                else:
                    # Default to English if not supported
                    return 'en'
                    
            except LangDetectException:
                # If langdetect fails, try script detection again
                return self._detect_by_script(cleaned_text) or 'en'
                
        except Exception as e:
            logger.error(f"Language detection failed: {e}")
            return 'en'  # Default to English on error
    
    def _detect_by_script(self, text: str) -> Optional[str]:
        """
        Detect language based on script patterns
        """
        try:
            for lang_code, pattern in self.language_patterns.items():
                if re.search(pattern, text):
                    return lang_code
            return None
        except Exception as e:
            logger.error(f"Script-based detection failed: {e}")
            return None
    
    def _clean_text_for_detection(self, text: str) -> str:
        """
        Clean text for better language detection
        """
        try:
            # Remove URLs, mentions, hashtags, and special characters
            cleaned = re.sub(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', '', text)
            cleaned = re.sub(r'@\w+', '', cleaned)
            cleaned = re.sub(r'#\w+', '', cleaned)
            cleaned = re.sub(r'[^\w\s\u0900-\u0DFF\u0A00-\u0AFF\u0B00-\u0BFF\u0C00-\u0CFF\u0D00-\u0D7F]', ' ', cleaned)
            cleaned = re.sub(r'\s+', ' ', cleaned).strip()
            
            return cleaned
        except Exception as e:
            logger.error(f"Text cleaning failed: {e}")
            return text
    
    async def get_language_confidence(self, text: str, detected_language: str) -> float:
        """
        Get confidence score for language detection
        """
        try:
            if not text or not text.strip():
                return 0.0
            
            cleaned_text = self._clean_text_for_detection(text)
            
            if len(cleaned_text) < 3:
                return 0.5  # Low confidence for very short text
            
            # For script-based languages, check character ratio
            if detected_language in self.language_patterns:
                pattern = self.language_patterns[detected_language]
                script_chars = len(re.findall(pattern, cleaned_text))
                total_chars = len(cleaned_text)
                
                if total_chars > 0:
                    script_ratio = script_chars / total_chars
                    # Higher ratio = higher confidence
                    return min(script_ratio * 2, 1.0)
            
            # For other languages, use text length as confidence indicator
            if len(cleaned_text) > 50:
                return 0.9
            elif len(cleaned_text) > 20:
                return 0.7
            elif len(cleaned_text) > 10:
                return 0.5
            else:
                return 0.3
                
        except Exception as e:
            logger.error(f"Language confidence calculation failed: {e}")
            return 0.5
    
    async def get_supported_languages(self) -> Dict[str, str]:
        """
        Get list of supported languages
        """
        return self.supported_languages.copy()
    
    async def is_language_supported(self, language_code: str) -> bool:
        """
        Check if a language is supported
        """
        return language_code in self.supported_languages
    
    async def get_language_name(self, language_code: str) -> Optional[str]:
        """
        Get the full name of a language from its code
        """
        return self.supported_languages.get(language_code)
    
    async def extract_language_features(self, text: str, language: str) -> Dict[str, Any]:
        """
        Extract language-specific features from text
        """
        try:
            features = {
                'language': language,
                'script_type': self._get_script_type(language),
                'character_count': len(text),
                'word_count': len(text.split()),
                'sentence_count': len([s for s in text.split('.') if s.strip()]),
                'has_numbers': bool(re.search(r'\d', text)),
                'has_special_chars': bool(re.search(r'[^\w\s]', text)),
                'has_emojis': bool(re.search(r'[\U0001F600-\U0001F64F\U0001F300-\U0001F5FF\U0001F680-\U0001F6FF\U0001F1E0-\U0001F1FF]', text))
            }
            
            # Language-specific features
            if language in self.language_patterns:
                pattern = self.language_patterns[language]
                script_chars = len(re.findall(pattern, text))
                features['script_character_count'] = script_chars
                features['script_ratio'] = script_chars / len(text) if len(text) > 0 else 0
            
            return features
            
        except Exception as e:
            logger.error(f"Language feature extraction failed: {e}")
            return {
                'language': language,
                'error': str(e)
            }
    
    def _get_script_type(self, language: str) -> str:
        """
        Get the script type for a language
        """
        script_types = {
            'en': 'Latin',
            'hi': 'Devanagari',
            'ta': 'Tamil',
            'te': 'Telugu',
            'bn': 'Bengali',
            'gu': 'Gujarati',
            'kn': 'Kannada',
            'ml': 'Malayalam',
            'mr': 'Devanagari',
            'pa': 'Gurmukhi',
            'or': 'Oriya',
            'as': 'Bengali'
        }
        
        return script_types.get(language, 'Unknown')
