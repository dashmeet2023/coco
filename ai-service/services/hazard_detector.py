import re
import asyncio
from typing import List, Dict, Any, Optional
import logging
from dataclasses import dataclass
import json
import os

logger = logging.getLogger(__name__)

@dataclass
class HazardKeyword:
    keyword: str
    category: str
    confidence: float
    language: str

class HazardDetector:
    """
    Hazard detection service for ocean-related hazards
    """
    
    def __init__(self):
        self.initialized = False
        self.hazard_keywords = {}
        self.hazard_patterns = {}
        
    async def initialize(self):
        """Initialize the hazard detector with keywords and patterns"""
        try:
            await self._load_hazard_keywords()
            await self._load_hazard_patterns()
            self.initialized = True
            logger.info("Hazard detector initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize hazard detector: {e}")
            raise
    
    def is_ready(self) -> bool:
        """Check if the service is ready"""
        return self.initialized
    
    async def _load_hazard_keywords(self):
        """Load hazard keywords for different languages"""
        # English keywords
        self.hazard_keywords['en'] = {
            'tsunami': [
                'tsunami', 'tidal wave', 'seismic wave', 'ocean wave', 'giant wave',
                'flood wave', 'tsunami warning', 'tsunami alert', 'evacuation',
                'high water', 'surge', 'inundation'
            ],
            'cyclone': [
                'cyclone', 'hurricane', 'typhoon', 'storm', 'tropical storm',
                'cyclonic storm', 'severe cyclonic storm', 'very severe cyclonic storm',
                'extremely severe cyclonic storm', 'super cyclonic storm',
                'wind speed', 'storm surge', 'gale', 'squall'
            ],
            'flood': [
                'flood', 'flooding', 'inundation', 'water level', 'high tide',
                'storm surge', 'coastal flooding', 'river flooding', 'flash flood',
                'waterlogged', 'submerged', 'overflow'
            ],
            'storm_surge': [
                'storm surge', 'surge', 'coastal surge', 'tidal surge',
                'water surge', 'ocean surge', 'sea surge', 'surge warning'
            ],
            'high_waves': [
                'high waves', 'rough sea', 'rough weather', 'heavy sea',
                'swell', 'wave height', 'dangerous waves', 'rogue wave',
                'freak wave', 'monster wave'
            ],
            'coastal_erosion': [
                'coastal erosion', 'beach erosion', 'shoreline erosion',
                'coastline erosion', 'land loss', 'beach loss', 'shore loss'
            ],
            'oil_spill': [
                'oil spill', 'oil leak', 'oil contamination', 'marine pollution',
                'oil slick', 'petroleum spill', 'crude oil', 'fuel spill'
            ],
            'marine_pollution': [
                'marine pollution', 'water pollution', 'ocean pollution',
                'sea pollution', 'contamination', 'toxic waste', 'chemical spill',
                'plastic pollution', 'garbage', 'debris'
            ],
            'severe_weather': [
                'severe weather', 'extreme weather', 'bad weather',
                'stormy weather', 'rough weather', 'dangerous weather',
                'weather warning', 'weather alert', 'severe conditions'
            ]
        }
        
        # Hindi keywords
        self.hazard_keywords['hi'] = {
            'tsunami': [
                'सुनामी', 'समुद्री लहर', 'जलप्रलय', 'बाढ़', 'पानी का बहाव',
                'सुनामी चेतावनी', 'खाली करना', 'उच्च जल', 'बाढ़ की लहर'
            ],
            'cyclone': [
                'चक्रवात', 'तूफान', 'आंधी', 'तूफानी हवा', 'गंभीर चक्रवात',
                'अत्यधिक गंभीर चक्रवात', 'सुपर चक्रवात', 'हवा की गति',
                'तूफानी लहर', 'तूफानी हवा'
            ],
            'flood': [
                'बाढ़', 'जलप्रलय', 'पानी भरना', 'जल स्तर', 'उच्च ज्वार',
                'तटीय बाढ़', 'नदी बाढ़', 'अचानक बाढ़', 'जलभराव'
            ],
            'high_waves': [
                'उच्च लहरें', 'खराब समुद्र', 'खराब मौसम', 'भारी समुद्र',
                'लहर की ऊंचाई', 'खतरनाक लहरें', 'असामान्य लहर'
            ],
            'severe_weather': [
                'गंभीर मौसम', 'चरम मौसम', 'खराब मौसम', 'तूफानी मौसम',
                'मौसम चेतावनी', 'मौसम अलर्ट', 'गंभीर स्थिति'
            ]
        }
        
        # Tamil keywords
        self.hazard_keywords['ta'] = {
            'tsunami': [
                'சுனாமி', 'கடல் அலை', 'வெள்ளம்', 'நீர் வெள்ளம்',
                'சுனாமி எச்சரிக்கை', 'காலி செய்தல்', 'உயர் நீர்'
            ],
            'cyclone': [
                'சூறாவளி', 'புயல்', 'காற்று', 'கடுமையான சூறாவளி',
                'மிக கடுமையான சூறாவளி', 'காற்று வேகம்', 'புயல் அலை'
            ],
            'flood': [
                'வெள்ளம்', 'நீர் வெள்ளம்', 'நீர் நிலை', 'உயர் அலை',
                'கடற்கரை வெள்ளம்', 'நதி வெள்ளம்', 'திடீர் வெள்ளம்'
            ],
            'high_waves': [
                'உயர் அலைகள்', 'மோசமான கடல்', 'மோசமான வானிலை',
                'கடுமையான கடல்', 'அலை உயரம்', 'ஆபத்தான அலைகள்'
            ],
            'severe_weather': [
                'கடுமையான வானிலை', 'தீவிர வானிலை', 'மோசமான வானிலை',
                'வானிலை எச்சரிக்கை', 'வானிலை அலர்ட்', 'கடுமையான நிலை'
            ]
        }
    
    async def _load_hazard_patterns(self):
        """Load regex patterns for hazard detection"""
        self.hazard_patterns = {
            'tsunami': [
                r'\b(tsunami|tidal wave|seismic wave)\b',
                r'\b(tsunami warning|tsunami alert)\b',
                r'\b(evacuation|evacuate)\b.*\b(tsunami|wave)\b'
            ],
            'cyclone': [
                r'\b(cyclone|hurricane|typhoon)\b',
                r'\b(severe|very severe|extremely severe|super)\s+(cyclonic storm|cyclone)\b',
                r'\b(storm surge|gale|squall)\b'
            ],
            'flood': [
                r'\b(flood|flooding|inundation)\b',
                r'\b(coastal|river|flash)\s+flood\b',
                r'\b(water level|high tide)\b'
            ],
            'storm_surge': [
                r'\b(storm surge|tidal surge|coastal surge)\b',
                r'\b(surge warning|surge alert)\b'
            ],
            'high_waves': [
                r'\b(high waves|rough sea|heavy sea)\b',
                r'\b(wave height|dangerous waves|rogue wave)\b',
                r'\b(rough weather|swell)\b'
            ],
            'coastal_erosion': [
                r'\b(coastal|beach|shoreline)\s+erosion\b',
                r'\b(land loss|beach loss|shore loss)\b'
            ],
            'oil_spill': [
                r'\b(oil spill|oil leak|oil contamination)\b',
                r'\b(oil slick|petroleum spill|crude oil)\b'
            ],
            'marine_pollution': [
                r'\b(marine|water|ocean|sea)\s+pollution\b',
                r'\b(contamination|toxic waste|chemical spill)\b',
                r'\b(plastic pollution|garbage|debris)\b'
            ],
            'severe_weather': [
                r'\b(severe|extreme|bad|stormy|rough|dangerous)\s+weather\b',
                r'\b(weather warning|weather alert)\b'
            ]
        }
    
    async def detect_hazard_type(self, text: str, language: str = 'en') -> Dict[str, Any]:
        """
        Detect the type of hazard mentioned in the text
        """
        try:
            if not self.initialized:
                raise Exception("Hazard detector not initialized")
            
            text_lower = text.lower()
            hazard_scores = {}
            
            # Check against keywords
            if language in self.hazard_keywords:
                for hazard_type, keywords in self.hazard_keywords[language].items():
                    score = 0
                    matches = []
                    
                    for keyword in keywords:
                        if keyword.lower() in text_lower:
                            score += 1
                            matches.append(keyword)
                    
                    if score > 0:
                        hazard_scores[hazard_type] = {
                            'score': score,
                            'matches': matches,
                            'confidence': min(score / len(keywords), 1.0)
                        }
            
            # Check against patterns
            for hazard_type, patterns in self.hazard_patterns.items():
                pattern_score = 0
                pattern_matches = []
                
                for pattern in patterns:
                    matches = re.findall(pattern, text_lower, re.IGNORECASE)
                    if matches:
                        pattern_score += len(matches)
                        pattern_matches.extend(matches)
                
                if pattern_score > 0:
                    if hazard_type in hazard_scores:
                        hazard_scores[hazard_type]['score'] += pattern_score
                        hazard_scores[hazard_type]['matches'].extend(pattern_matches)
                        hazard_scores[hazard_type]['confidence'] = min(
                            hazard_scores[hazard_type]['score'] / 10, 1.0
                        )
                    else:
                        hazard_scores[hazard_type] = {
                            'score': pattern_score,
                            'matches': pattern_matches,
                            'confidence': min(pattern_score / 5, 1.0)
                        }
            
            # Determine the most likely hazard type
            if hazard_scores:
                best_hazard = max(hazard_scores.items(), key=lambda x: x[1]['confidence'])
                hazard_type = best_hazard[0]
                confidence = best_hazard[1]['confidence']
            else:
                hazard_type = 'other'
                confidence = 0.0
            
            return {
                'hazard_type': hazard_type,
                'confidence': round(confidence, 3),
                'all_scores': hazard_scores,
                'is_hazard_related': confidence > 0.3
            }
            
        except Exception as e:
            logger.error(f"Hazard detection failed: {e}")
            return {
                'hazard_type': 'other',
                'confidence': 0.0,
                'error': str(e),
                'is_hazard_related': False
            }
    
    async def extract_keywords(self, text: str, language: str = 'en') -> Dict[str, Any]:
        """
        Extract hazard-related keywords from text
        """
        try:
            if not self.initialized:
                raise Exception("Hazard detector not initialized")
            
            text_lower = text.lower()
            found_keywords = []
            
            if language in self.hazard_keywords:
                for hazard_type, keywords in self.hazard_keywords[language].items():
                    for keyword in keywords:
                        if keyword.lower() in text_lower:
                            # Calculate confidence based on context
                            confidence = self._calculate_keyword_confidence(text, keyword)
                            
                            found_keywords.append({
                                'keyword': keyword,
                                'category': hazard_type,
                                'confidence': confidence,
                                'language': language
                            })
            
            # Remove duplicates and sort by confidence
            unique_keywords = {}
            for kw in found_keywords:
                key = kw['keyword'].lower()
                if key not in unique_keywords or kw['confidence'] > unique_keywords[key]['confidence']:
                    unique_keywords[key] = kw
            
            sorted_keywords = sorted(unique_keywords.values(), key=lambda x: x['confidence'], reverse=True)
            
            return {
                'keywords': sorted_keywords,
                'count': len(sorted_keywords),
                'categories': list(set(kw['category'] for kw in sorted_keywords))
            }
            
        except Exception as e:
            logger.error(f"Keyword extraction failed: {e}")
            return {
                'keywords': [],
                'count': 0,
                'categories': [],
                'error': str(e)
            }
    
    def _calculate_keyword_confidence(self, text: str, keyword: str) -> float:
        """
        Calculate confidence score for a keyword based on context
        """
        try:
            text_lower = text.lower()
            keyword_lower = keyword.lower()
            
            # Base confidence
            confidence = 0.5
            
            # Boost confidence if keyword appears multiple times
            count = text_lower.count(keyword_lower)
            if count > 1:
                confidence += min(count * 0.1, 0.3)
            
            # Boost confidence if keyword is near other hazard-related words
            hazard_context_words = ['warning', 'alert', 'danger', 'emergency', 'evacuate', 'urgent']
            for context_word in hazard_context_words:
                if context_word in text_lower:
                    # Check if context word is near the keyword
                    keyword_pos = text_lower.find(keyword_lower)
                    context_pos = text_lower.find(context_word)
                    if abs(keyword_pos - context_pos) < 50:  # Within 50 characters
                        confidence += 0.2
                        break
            
            # Boost confidence if keyword is at the beginning or end of sentences
            sentences = text.split('.')
            for sentence in sentences:
                sentence_lower = sentence.lower().strip()
                if sentence_lower.startswith(keyword_lower) or sentence_lower.endswith(keyword_lower):
                    confidence += 0.1
                    break
            
            return min(confidence, 1.0)
            
        except Exception as e:
            logger.error(f"Failed to calculate keyword confidence: {e}")
            return 0.5
    
    async def get_keywords_by_language(self, language: str = 'en') -> Dict[str, Any]:
        """
        Get all hazard keywords for a specific language
        """
        try:
            if language not in self.hazard_keywords:
                return {
                    'language': language,
                    'keywords': {},
                    'total_keywords': 0,
                    'categories': []
                }
            
            keywords = self.hazard_keywords[language]
            total_keywords = sum(len(kw_list) for kw_list in keywords.values())
            
            return {
                'language': language,
                'keywords': keywords,
                'total_keywords': total_keywords,
                'categories': list(keywords.keys())
            }
            
        except Exception as e:
            logger.error(f"Failed to get keywords by language: {e}")
            return {
                'language': language,
                'keywords': {},
                'total_keywords': 0,
                'categories': [],
                'error': str(e)
            }
