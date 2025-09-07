import asyncio
from typing import Dict, Any, List, Optional
import logging
import re
from collections import Counter
import string

logger = logging.getLogger(__name__)

class TextAnalyzer:
    """
    General text analysis service
    """
    
    def __init__(self):
        self.initialized = False
        
    async def initialize(self):
        """Initialize the text analyzer"""
        try:
            self.initialized = True
            logger.info("Text analyzer initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize text analyzer: {e}")
            raise
    
    def is_ready(self) -> bool:
        """Check if the service is ready"""
        return self.initialized
    
    async def analyze_text_structure(self, text: str) -> Dict[str, Any]:
        """
        Analyze the structure and characteristics of the text
        """
        try:
            if not self.initialized:
                raise Exception("Text analyzer not initialized")
            
            # Basic text statistics
            char_count = len(text)
            word_count = len(text.split())
            sentence_count = len([s for s in text.split('.') if s.strip()])
            paragraph_count = len([p for p in text.split('\n\n') if p.strip()])
            
            # Character analysis
            char_analysis = self._analyze_characters(text)
            
            # Word analysis
            word_analysis = self._analyze_words(text)
            
            # Sentence analysis
            sentence_analysis = self._analyze_sentences(text)
            
            # Readability metrics
            readability = self._calculate_readability(text)
            
            return {
                'basic_stats': {
                    'character_count': char_count,
                    'word_count': word_count,
                    'sentence_count': sentence_count,
                    'paragraph_count': paragraph_count
                },
                'character_analysis': char_analysis,
                'word_analysis': word_analysis,
                'sentence_analysis': sentence_analysis,
                'readability': readability
            }
            
        except Exception as e:
            logger.error(f"Text structure analysis failed: {e}")
            return {
                'error': str(e)
            }
    
    def _analyze_characters(self, text: str) -> Dict[str, Any]:
        """
        Analyze character distribution and types
        """
        try:
            char_count = len(text)
            if char_count == 0:
                return {
                    'total': 0,
                    'alphabetic': 0,
                    'numeric': 0,
                    'punctuation': 0,
                    'whitespace': 0,
                    'special': 0
                }
            
            alphabetic = sum(1 for c in text if c.isalpha())
            numeric = sum(1 for c in text if c.isdigit())
            punctuation = sum(1 for c in text if c in string.punctuation)
            whitespace = sum(1 for c in text if c.isspace())
            special = char_count - alphabetic - numeric - punctuation - whitespace
            
            return {
                'total': char_count,
                'alphabetic': alphabetic,
                'numeric': numeric,
                'punctuation': punctuation,
                'whitespace': whitespace,
                'special': special,
                'ratios': {
                    'alphabetic': round(alphabetic / char_count, 3),
                    'numeric': round(numeric / char_count, 3),
                    'punctuation': round(punctuation / char_count, 3),
                    'whitespace': round(whitespace / char_count, 3),
                    'special': round(special / char_count, 3)
                }
            }
        except Exception as e:
            logger.error(f"Character analysis failed: {e}")
            return {'error': str(e)}
    
    def _analyze_words(self, text: str) -> Dict[str, Any]:
        """
        Analyze word characteristics
        """
        try:
            words = text.split()
            if not words:
                return {
                    'total': 0,
                    'unique': 0,
                    'average_length': 0,
                    'longest_word': '',
                    'shortest_word': '',
                    'most_common': []
                }
            
            word_lengths = [len(word) for word in words]
            unique_words = set(word.lower() for word in words)
            word_freq = Counter(word.lower() for word in words)
            
            return {
                'total': len(words),
                'unique': len(unique_words),
                'average_length': round(sum(word_lengths) / len(word_lengths), 2),
                'longest_word': max(words, key=len),
                'shortest_word': min(words, key=len),
                'most_common': word_freq.most_common(10),
                'length_distribution': {
                    'short_words': sum(1 for length in word_lengths if length <= 3),
                    'medium_words': sum(1 for length in word_lengths if 4 <= length <= 7),
                    'long_words': sum(1 for length in word_lengths if length >= 8)
                }
            }
        except Exception as e:
            logger.error(f"Word analysis failed: {e}")
            return {'error': str(e)}
    
    def _analyze_sentences(self, text: str) -> Dict[str, Any]:
        """
        Analyze sentence characteristics
        """
        try:
            sentences = [s.strip() for s in text.split('.') if s.strip()]
            if not sentences:
                return {
                    'total': 0,
                    'average_length': 0,
                    'longest_sentence': '',
                    'shortest_sentence': ''
                }
            
            sentence_lengths = [len(s.split()) for s in sentences]
            
            return {
                'total': len(sentences),
                'average_length': round(sum(sentence_lengths) / len(sentence_lengths), 2),
                'longest_sentence': max(sentences, key=lambda s: len(s.split())),
                'shortest_sentence': min(sentences, key=lambda s: len(s.split())),
                'length_distribution': {
                    'short_sentences': sum(1 for length in sentence_lengths if length <= 10),
                    'medium_sentences': sum(1 for length in sentence_lengths if 11 <= length <= 20),
                    'long_sentences': sum(1 for length in sentence_lengths if length >= 21)
                }
            }
        except Exception as e:
            logger.error(f"Sentence analysis failed: {e}")
            return {'error': str(e)}
    
    def _calculate_readability(self, text: str) -> Dict[str, Any]:
        """
        Calculate basic readability metrics
        """
        try:
            words = text.split()
            sentences = [s.strip() for s in text.split('.') if s.strip()]
            
            if not words or not sentences:
                return {
                    'flesch_reading_ease': 0,
                    'flesch_kincaid_grade': 0,
                    'automated_readability_index': 0
                }
            
            # Count syllables (simplified)
            total_syllables = sum(self._count_syllables(word) for word in words)
            
            # Flesch Reading Ease
            avg_sentence_length = len(words) / len(sentences)
            avg_syllables_per_word = total_syllables / len(words)
            flesch_score = 206.835 - (1.015 * avg_sentence_length) - (84.6 * avg_syllables_per_word)
            
            # Flesch-Kincaid Grade Level
            fk_grade = (0.39 * avg_sentence_length) + (11.8 * avg_syllables_per_word) - 15.59
            
            # Automated Readability Index
            char_count = len(text.replace(' ', ''))
            ari = (4.71 * (char_count / len(words))) + (0.5 * (len(words) / len(sentences))) - 21.43
            
            return {
                'flesch_reading_ease': round(flesch_score, 2),
                'flesch_kincaid_grade': round(fk_grade, 2),
                'automated_readability_index': round(ari, 2),
                'reading_level': self._get_reading_level(flesch_score)
            }
        except Exception as e:
            logger.error(f"Readability calculation failed: {e}")
            return {'error': str(e)}
    
    def _count_syllables(self, word: str) -> int:
        """
        Count syllables in a word (simplified)
        """
        try:
            word = word.lower()
            vowels = 'aeiouy'
            syllable_count = 0
            prev_was_vowel = False
            
            for char in word:
                if char in vowels:
                    if not prev_was_vowel:
                        syllable_count += 1
                    prev_was_vowel = True
                else:
                    prev_was_vowel = False
            
            # Handle silent 'e'
            if word.endswith('e') and syllable_count > 1:
                syllable_count -= 1
            
            return max(1, syllable_count)
        except Exception:
            return 1
    
    def _get_reading_level(self, flesch_score: float) -> str:
        """
        Get reading level based on Flesch score
        """
        if flesch_score >= 90:
            return 'Very Easy'
        elif flesch_score >= 80:
            return 'Easy'
        elif flesch_score >= 70:
            return 'Fairly Easy'
        elif flesch_score >= 60:
            return 'Standard'
        elif flesch_score >= 50:
            return 'Fairly Difficult'
        elif flesch_score >= 30:
            return 'Difficult'
        else:
            return 'Very Difficult'
    
    async def extract_key_phrases(self, text: str, max_phrases: int = 10) -> List[Dict[str, Any]]:
        """
        Extract key phrases from text
        """
        try:
            if not self.initialized:
                raise Exception("Text analyzer not initialized")
            
            # Simple key phrase extraction based on word frequency and position
            words = text.lower().split()
            word_freq = Counter(words)
            
            # Remove common stop words
            stop_words = {
                'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
                'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have',
                'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
                'may', 'might', 'can', 'this', 'that', 'these', 'those', 'i', 'you',
                'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them'
            }
            
            # Filter out stop words and short words
            filtered_words = {
                word: freq for word, freq in word_freq.items()
                if word not in stop_words and len(word) > 2
            }
            
            # Get top phrases
            top_phrases = []
            for word, freq in Counter(filtered_words).most_common(max_phrases):
                # Calculate importance score
                importance = freq * len(word)  # Frequency * word length
                top_phrases.append({
                    'phrase': word,
                    'frequency': freq,
                    'importance': importance
                })
            
            return top_phrases
            
        except Exception as e:
            logger.error(f"Key phrase extraction failed: {e}")
            return []
    
    async def detect_text_type(self, text: str) -> Dict[str, Any]:
        """
        Detect the type of text (news, social media, formal, etc.)
        """
        try:
            if not self.initialized:
                raise Exception("Text analyzer not initialized")
            
            text_lower = text.lower()
            
            # Social media indicators
            social_indicators = ['@', '#', 'http', 'www', 'lol', 'omg', 'wtf', 'btw', 'fyi']
            social_score = sum(1 for indicator in social_indicators if indicator in text_lower)
            
            # News indicators
            news_indicators = ['according to', 'reported', 'sources say', 'breaking', 'update', 'latest']
            news_score = sum(1 for indicator in news_indicators if indicator in text_lower)
            
            # Formal indicators
            formal_indicators = ['therefore', 'however', 'furthermore', 'moreover', 'consequently']
            formal_score = sum(1 for indicator in formal_indicators if indicator in text_lower)
            
            # Determine text type
            if social_score > news_score and social_score > formal_score:
                text_type = 'social_media'
            elif news_score > formal_score:
                text_type = 'news'
            elif formal_score > 0:
                text_type = 'formal'
            else:
                text_type = 'general'
            
            return {
                'text_type': text_type,
                'confidence': max(social_score, news_score, formal_score) / 5,
                'indicators': {
                    'social_media': social_score,
                    'news': news_score,
                    'formal': formal_score
                }
            }
            
        except Exception as e:
            logger.error(f"Text type detection failed: {e}")
            return {
                'text_type': 'unknown',
                'confidence': 0.0,
                'error': str(e)
            }
