import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Language resources
const resources = {
  en: {
    translation: {
      // Common
      'common.loading': 'Loading...',
      'common.error': 'Error',
      'common.success': 'Success',
      'common.cancel': 'Cancel',
      'common.save': 'Save',
      'common.edit': 'Edit',
      'common.delete': 'Delete',
      'common.view': 'View',
      'common.create': 'Create',
      'common.update': 'Update',
      'common.search': 'Search',
      'common.filter': 'Filter',
      'common.clear': 'Clear',
      'common.submit': 'Submit',
      'common.back': 'Back',
      'common.next': 'Next',
      'common.previous': 'Previous',
      'common.close': 'Close',
      'common.yes': 'Yes',
      'common.no': 'No',
      'common.confirm': 'Confirm',
      'common.required': 'Required',
      'common.optional': 'Optional',
      
      // Navigation
      'nav.dashboard': 'Dashboard',
      'nav.reports': 'Reports',
      'nav.socialMedia': 'Social Media',
      'nav.analytics': 'Analytics',
      'nav.profile': 'Profile',
      'nav.users': 'Users',
      'nav.logout': 'Logout',
      
      // Auth
      'auth.login': 'Login',
      'auth.register': 'Register',
      'auth.logout': 'Logout',
      'auth.email': 'Email',
      'auth.password': 'Password',
      'auth.confirmPassword': 'Confirm Password',
      'auth.name': 'Name',
      'auth.phone': 'Phone',
      'auth.role': 'Role',
      'auth.forgotPassword': 'Forgot Password?',
      'auth.rememberMe': 'Remember Me',
      'auth.loginSuccess': 'Login successful',
      'auth.logoutSuccess': 'Logout successful',
      'auth.registerSuccess': 'Registration successful',
      'auth.loginError': 'Login failed',
      'auth.registerError': 'Registration failed',
      
      // Roles
      'role.citizen': 'Citizen',
      'role.official': 'Official',
      'role.analyst': 'Analyst',
      
      // Hazard Types
      'hazard.tsunami': 'Tsunami',
      'hazard.cyclone': 'Cyclone',
      'hazard.flood': 'Flood',
      'hazard.stormSurge': 'Storm Surge',
      'hazard.highWaves': 'High Waves',
      'hazard.coastalErosion': 'Coastal Erosion',
      'hazard.oilSpill': 'Oil Spill',
      'hazard.marinePollution': 'Marine Pollution',
      'hazard.severeWeather': 'Severe Weather',
      'hazard.other': 'Other',
      
      // Severity Levels
      'severity.low': 'Low',
      'severity.medium': 'Medium',
      'severity.high': 'High',
      'severity.critical': 'Critical',
      
      // Status
      'status.pending': 'Pending',
      'status.underReview': 'Under Review',
      'status.validated': 'Validated',
      'status.rejected': 'Rejected',
      'status.resolved': 'Resolved',
      
      // Dashboard
      'dashboard.title': 'Dashboard',
      'dashboard.overview': 'Overview',
      'dashboard.recentReports': 'Recent Reports',
      'dashboard.hotspots': 'Hotspots',
      'dashboard.statistics': 'Statistics',
      'dashboard.totalReports': 'Total Reports',
      'dashboard.pendingReports': 'Pending Reports',
      'dashboard.validatedReports': 'Validated Reports',
      'dashboard.criticalReports': 'Critical Reports',
      'dashboard.socialMediaPosts': 'Social Media Posts',
      'dashboard.hazardRelatedPosts': 'Hazard Related Posts',
      
      // Reports
      'reports.title': 'Reports',
      'reports.create': 'Create Report',
      'reports.myReports': 'My Reports',
      'reports.allReports': 'All Reports',
      'reports.title': 'Title',
      'reports.description': 'Description',
      'reports.location': 'Location',
      'reports.media': 'Media',
      'reports.tags': 'Tags',
      'reports.anonymous': 'Submit Anonymously',
      'reports.createSuccess': 'Report created successfully',
      'reports.createError': 'Failed to create report',
      'reports.updateSuccess': 'Report updated successfully',
      'reports.updateError': 'Failed to update report',
      'reports.deleteSuccess': 'Report deleted successfully',
      'reports.deleteError': 'Failed to delete report',
      
      // Social Media
      'social.title': 'Social Media',
      'social.posts': 'Posts',
      'social.analysis': 'Analysis',
      'social.sentiment': 'Sentiment',
      'social.trending': 'Trending Keywords',
      'social.platforms': 'Platforms',
      'social.hazardRelated': 'Hazard Related',
      'social.positive': 'Positive',
      'social.negative': 'Negative',
      'social.neutral': 'Neutral',
      'social.panic': 'Panic',
      'social.fear': 'Fear',
      'social.awareness': 'Awareness',
      
      // Analytics
      'analytics.title': 'Analytics',
      'analytics.overview': 'Overview',
      'analytics.trends': 'Trends',
      'analytics.hotspots': 'Hotspots',
      'analytics.sentiment': 'Sentiment Analysis',
      'analytics.keywords': 'Keyword Analysis',
      'analytics.platforms': 'Platform Analysis',
      
      // Profile
      'profile.title': 'Profile',
      'profile.personalInfo': 'Personal Information',
      'profile.preferences': 'Preferences',
      'profile.changePassword': 'Change Password',
      'profile.currentPassword': 'Current Password',
      'profile.newPassword': 'New Password',
      'profile.confirmNewPassword': 'Confirm New Password',
      'profile.updateSuccess': 'Profile updated successfully',
      'profile.updateError': 'Failed to update profile',
      'profile.passwordSuccess': 'Password changed successfully',
      'profile.passwordError': 'Failed to change password',
      
      // Users
      'users.title': 'Users',
      'users.allUsers': 'All Users',
      'users.activeUsers': 'Active Users',
      'users.role': 'Role',
      'users.status': 'Status',
      'users.lastLogin': 'Last Login',
      'users.createdAt': 'Created At',
      
      // Map
      'map.title': 'Map View',
      'map.zoomIn': 'Zoom In',
      'map.zoomOut': 'Zoom Out',
      'map.reset': 'Reset View',
      'map.layers': 'Layers',
      'map.satellite': 'Satellite',
      'map.street': 'Street',
      'map.terrain': 'Terrain',
      
      // Errors
      'error.notFound': 'Page not found',
      'error.unauthorized': 'Unauthorized access',
      'error.forbidden': 'Access forbidden',
      'error.serverError': 'Server error',
      'error.networkError': 'Network error',
      'error.validationError': 'Validation error',
      
      // Validation
      'validation.required': 'This field is required',
      'validation.email': 'Please enter a valid email',
      'validation.password': 'Password must be at least 6 characters',
      'validation.passwordMatch': 'Passwords do not match',
      'validation.phone': 'Please enter a valid phone number',
      'validation.minLength': 'Minimum length is {{min}} characters',
      'validation.maxLength': 'Maximum length is {{max}} characters',
    }
  },
  hi: {
    translation: {
      // Common
      'common.loading': 'लोड हो रहा है...',
      'common.error': 'त्रुटि',
      'common.success': 'सफलता',
      'common.cancel': 'रद्द करें',
      'common.save': 'सहेजें',
      'common.edit': 'संपादित करें',
      'common.delete': 'हटाएं',
      'common.view': 'देखें',
      'common.create': 'बनाएं',
      'common.update': 'अपडेट करें',
      'common.search': 'खोजें',
      'common.filter': 'फिल्टर',
      'common.clear': 'साफ करें',
      'common.submit': 'जमा करें',
      'common.back': 'वापस',
      'common.next': 'अगला',
      'common.previous': 'पिछला',
      'common.close': 'बंद करें',
      'common.yes': 'हां',
      'common.no': 'नहीं',
      'common.confirm': 'पुष्टि करें',
      'common.required': 'आवश्यक',
      'common.optional': 'वैकल्पिक',
      
      // Navigation
      'nav.dashboard': 'डैशबोर्ड',
      'nav.reports': 'रिपोर्ट्स',
      'nav.socialMedia': 'सोशल मीडिया',
      'nav.analytics': 'विश्लेषण',
      'nav.profile': 'प्रोफाइल',
      'nav.users': 'उपयोगकर्ता',
      'nav.logout': 'लॉगआउट',
      
      // Auth
      'auth.login': 'लॉगिन',
      'auth.register': 'रजिस्टर',
      'auth.logout': 'लॉगआउट',
      'auth.email': 'ईमेल',
      'auth.password': 'पासवर्ड',
      'auth.confirmPassword': 'पासवर्ड की पुष्टि करें',
      'auth.name': 'नाम',
      'auth.phone': 'फोन',
      'auth.role': 'भूमिका',
      'auth.forgotPassword': 'पासवर्ड भूल गए?',
      'auth.rememberMe': 'मुझे याद रखें',
      'auth.loginSuccess': 'लॉगिन सफल',
      'auth.logoutSuccess': 'लॉगआउट सफल',
      'auth.registerSuccess': 'रजिस्ट्रेशन सफल',
      'auth.loginError': 'लॉगिन असफल',
      'auth.registerError': 'रजिस्ट्रेशन असफल',
      
      // Roles
      'role.citizen': 'नागरिक',
      'role.official': 'अधिकारी',
      'role.analyst': 'विश्लेषक',
      
      // Hazard Types
      'hazard.tsunami': 'सुनामी',
      'hazard.cyclone': 'चक्रवात',
      'hazard.flood': 'बाढ़',
      'hazard.stormSurge': 'तूफानी लहर',
      'hazard.highWaves': 'उच्च लहरें',
      'hazard.coastalErosion': 'तटीय कटाव',
      'hazard.oilSpill': 'तेल रिसाव',
      'hazard.marinePollution': 'समुद्री प्रदूषण',
      'hazard.severeWeather': 'गंभीर मौसम',
      'hazard.other': 'अन्य',
      
      // Severity Levels
      'severity.low': 'कम',
      'severity.medium': 'मध्यम',
      'severity.high': 'उच्च',
      'severity.critical': 'गंभीर',
      
      // Status
      'status.pending': 'लंबित',
      'status.underReview': 'समीक्षा के तहत',
      'status.validated': 'सत्यापित',
      'status.rejected': 'अस्वीकृत',
      'status.resolved': 'हल',
      
      // Dashboard
      'dashboard.title': 'डैशबोर्ड',
      'dashboard.overview': 'अवलोकन',
      'dashboard.recentReports': 'हाल की रिपोर्ट्स',
      'dashboard.hotspots': 'हॉटस्पॉट्स',
      'dashboard.statistics': 'आंकड़े',
      'dashboard.totalReports': 'कुल रिपोर्ट्स',
      'dashboard.pendingReports': 'लंबित रिपोर्ट्स',
      'dashboard.validatedReports': 'सत्यापित रिपोर्ट्स',
      'dashboard.criticalReports': 'गंभीर रिपोर्ट्स',
      'dashboard.socialMediaPosts': 'सोशल मीडिया पोस्ट्स',
      'dashboard.hazardRelatedPosts': 'खतरा संबंधी पोस्ट्स',
      
      // Reports
      'reports.title': 'रिपोर्ट्स',
      'reports.create': 'रिपोर्ट बनाएं',
      'reports.myReports': 'मेरी रिपोर्ट्स',
      'reports.allReports': 'सभी रिपोर्ट्स',
      'reports.title': 'शीर्षक',
      'reports.description': 'विवरण',
      'reports.location': 'स्थान',
      'reports.media': 'मीडिया',
      'reports.tags': 'टैग्स',
      'reports.anonymous': 'गुमनाम रूप से जमा करें',
      'reports.createSuccess': 'रिपोर्ट सफलतापूर्वक बनाई गई',
      'reports.createError': 'रिपोर्ट बनाने में असफल',
      'reports.updateSuccess': 'रिपोर्ट सफलतापूर्वक अपडेट की गई',
      'reports.updateError': 'रिपोर्ट अपडेट करने में असफल',
      'reports.deleteSuccess': 'रिपोर्ट सफलतापूर्वक हटाई गई',
      'reports.deleteError': 'रिपोर्ट हटाने में असफल',
      
      // Social Media
      'social.title': 'सोशल मीडिया',
      'social.posts': 'पोस्ट्स',
      'social.analysis': 'विश्लेषण',
      'social.sentiment': 'भावना',
      'social.trending': 'ट्रेंडिंग कीवर्ड्स',
      'social.platforms': 'प्लेटफॉर्म्स',
      'social.hazardRelated': 'खतरा संबंधी',
      'social.positive': 'सकारात्मक',
      'social.negative': 'नकारात्मक',
      'social.neutral': 'तटस्थ',
      'social.panic': 'आतंक',
      'social.fear': 'डर',
      'social.awareness': 'जागरूकता',
      
      // Analytics
      'analytics.title': 'विश्लेषण',
      'analytics.overview': 'अवलोकन',
      'analytics.trends': 'ट्रेंड्स',
      'analytics.hotspots': 'हॉटस्पॉट्स',
      'analytics.sentiment': 'भावना विश्लेषण',
      'analytics.keywords': 'कीवर्ड विश्लेषण',
      'analytics.platforms': 'प्लेटफॉर्म विश्लेषण',
      
      // Profile
      'profile.title': 'प्रोफाइल',
      'profile.personalInfo': 'व्यक्तिगत जानकारी',
      'profile.preferences': 'प्राथमिकताएं',
      'profile.changePassword': 'पासवर्ड बदलें',
      'profile.currentPassword': 'वर्तमान पासवर्ड',
      'profile.newPassword': 'नया पासवर्ड',
      'profile.confirmNewPassword': 'नए पासवर्ड की पुष्टि करें',
      'profile.updateSuccess': 'प्रोफाइल सफलतापूर्वक अपडेट की गई',
      'profile.updateError': 'प्रोफाइल अपडेट करने में असफल',
      'profile.passwordSuccess': 'पासवर्ड सफलतापूर्वक बदला गया',
      'profile.passwordError': 'पासवर्ड बदलने में असफल',
      
      // Users
      'users.title': 'उपयोगकर्ता',
      'users.allUsers': 'सभी उपयोगकर्ता',
      'users.activeUsers': 'सक्रिय उपयोगकर्ता',
      'users.role': 'भूमिका',
      'users.status': 'स्थिति',
      'users.lastLogin': 'अंतिम लॉगिन',
      'users.createdAt': 'बनाया गया',
      
      // Map
      'map.title': 'मानचित्र दृश्य',
      'map.zoomIn': 'ज़ूम इन',
      'map.zoomOut': 'ज़ूम आउट',
      'map.reset': 'दृश्य रीसेट करें',
      'map.layers': 'परतें',
      'map.satellite': 'उपग्रह',
      'map.street': 'सड़क',
      'map.terrain': 'भूभाग',
      
      // Errors
      'error.notFound': 'पेज नहीं मिला',
      'error.unauthorized': 'अनधिकृत पहुंच',
      'error.forbidden': 'पहुंच निषिद्ध',
      'error.serverError': 'सर्वर त्रुटि',
      'error.networkError': 'नेटवर्क त्रुटि',
      'error.validationError': 'सत्यापन त्रुटि',
      
      // Validation
      'validation.required': 'यह फ़ील्ड आवश्यक है',
      'validation.email': 'कृपया एक वैध ईमेल दर्ज करें',
      'validation.password': 'पासवर्ड कम से कम 6 अक्षर का होना चाहिए',
      'validation.passwordMatch': 'पासवर्ड मेल नहीं खाते',
      'validation.phone': 'कृपया एक वैध फोन नंबर दर्ज करें',
      'validation.minLength': 'न्यूनतम लंबाई {{min}} अक्षर है',
      'validation.maxLength': 'अधिकतम लंबाई {{max}} अक्षर है',
    }
  },
  ta: {
    translation: {
      // Common
      'common.loading': 'ஏற்றுகிறது...',
      'common.error': 'பிழை',
      'common.success': 'வெற்றி',
      'common.cancel': 'ரத்து செய்',
      'common.save': 'சேமி',
      'common.edit': 'திருத்து',
      'common.delete': 'நீக்கு',
      'common.view': 'பார்',
      'common.create': 'உருவாக்கு',
      'common.update': 'புதுப்பி',
      'common.search': 'தேடு',
      'common.filter': 'வடிகட்டு',
      'common.clear': 'அழி',
      'common.submit': 'சமர்ப்பி',
      'common.back': 'பின்',
      'common.next': 'அடுத்து',
      'common.previous': 'முந்தைய',
      'common.close': 'மூடு',
      'common.yes': 'ஆம்',
      'common.no': 'இல்லை',
      'common.confirm': 'உறுதிப்படுத்து',
      'common.required': 'தேவை',
      'common.optional': 'விருப்பமானது',
      
      // Navigation
      'nav.dashboard': 'டாஷ்போர்டு',
      'nav.reports': 'அறிக்கைகள்',
      'nav.socialMedia': 'சமூக ஊடகம்',
      'nav.analytics': 'பகுப்பாய்வு',
      'nav.profile': 'சுயவிவரம்',
      'nav.users': 'பயனர்கள்',
      'nav.logout': 'வெளியேறு',
      
      // Auth
      'auth.login': 'உள்நுழை',
      'auth.register': 'பதிவு',
      'auth.logout': 'வெளியேறு',
      'auth.email': 'மின்னஞ்சல்',
      'auth.password': 'கடவுச்சொல்',
      'auth.confirmPassword': 'கடவுச்சொல்லை உறுதிப்படுத்து',
      'auth.name': 'பெயர்',
      'auth.phone': 'தொலைபேசி',
      'auth.role': 'பங்கு',
      'auth.forgotPassword': 'கடவுச்சொல் மறந்துவிட்டதா?',
      'auth.rememberMe': 'என்னை நினைவில் வைத்துக்கொள்',
      'auth.loginSuccess': 'உள்நுழைவு வெற்றிகரமானது',
      'auth.logoutSuccess': 'வெளியேறுதல் வெற்றிகரமானது',
      'auth.registerSuccess': 'பதிவு வெற்றிகரமானது',
      'auth.loginError': 'உள்நுழைவு தோல்வி',
      'auth.registerError': 'பதிவு தோல்வி',
      
      // Roles
      'role.citizen': 'குடிமகன்',
      'role.official': 'அதிகாரி',
      'role.analyst': 'பகுப்பாய்வாளர்',
      
      // Hazard Types
      'hazard.tsunami': 'சுனாமி',
      'hazard.cyclone': 'சூறாவளி',
      'hazard.flood': 'வெள்ளம்',
      'hazard.stormSurge': 'புயல் அலை',
      'hazard.highWaves': 'உயர் அலைகள்',
      'hazard.coastalErosion': 'கடற்கரை அரிப்பு',
      'hazard.oilSpill': 'எண்ணெய் கசிவு',
      'hazard.marinePollution': 'கடல் மாசுபாடு',
      'hazard.severeWeather': 'கடுமையான வானிலை',
      'hazard.other': 'மற்றவை',
      
      // Severity Levels
      'severity.low': 'குறைந்த',
      'severity.medium': 'நடுத்தர',
      'severity.high': 'உயர்',
      'severity.critical': 'முக்கியமான',
      
      // Status
      'status.pending': 'நிலுவையில்',
      'status.underReview': 'மறுஆய்வில்',
      'status.validated': 'சரிபார்க்கப்பட்டது',
      'status.rejected': 'நிராகரிக்கப்பட்டது',
      'status.resolved': 'தீர்வு காணப்பட்டது',
      
      // Dashboard
      'dashboard.title': 'டாஷ்போர்டு',
      'dashboard.overview': 'கண்ணோட்டம்',
      'dashboard.recentReports': 'சமீபத்திய அறிக்கைகள்',
      'dashboard.hotspots': 'சூடான இடங்கள்',
      'dashboard.statistics': 'புள்ளிவிவரங்கள்',
      'dashboard.totalReports': 'மொத்த அறிக்கைகள்',
      'dashboard.pendingReports': 'நிலுவையில் உள்ள அறிக்கைகள்',
      'dashboard.validatedReports': 'சரிபார்க்கப்பட்ட அறிக்கைகள்',
      'dashboard.criticalReports': 'முக்கியமான அறிக்கைகள்',
      'dashboard.socialMediaPosts': 'சமூக ஊடக இடுகைகள்',
      'dashboard.hazardRelatedPosts': 'அபாயம் தொடர்பான இடுகைகள்',
      
      // Reports
      'reports.title': 'அறிக்கைகள்',
      'reports.create': 'அறிக்கை உருவாக்கு',
      'reports.myReports': 'எனது அறிக்கைகள்',
      'reports.allReports': 'அனைத்து அறிக்கைகள்',
      'reports.title': 'தலைப்பு',
      'reports.description': 'விளக்கம்',
      'reports.location': 'இடம்',
      'reports.media': 'ஊடகம்',
      'reports.tags': 'குறிச்சொற்கள்',
      'reports.anonymous': 'பெயரில்லாமல் சமர்ப்பி',
      'reports.createSuccess': 'அறிக்கை வெற்றிகரமாக உருவாக்கப்பட்டது',
      'reports.createError': 'அறிக்கை உருவாக்க முடியவில்லை',
      'reports.updateSuccess': 'அறிக்கை வெற்றிகரமாக புதுப்பிக்கப்பட்டது',
      'reports.updateError': 'அறிக்கை புதுப்பிக்க முடியவில்லை',
      'reports.deleteSuccess': 'அறிக்கை வெற்றிகரமாக நீக்கப்பட்டது',
      'reports.deleteError': 'அறிக்கை நீக்க முடியவில்லை',
      
      // Social Media
      'social.title': 'சமூக ஊடகம்',
      'social.posts': 'இடுகைகள்',
      'social.analysis': 'பகுப்பாய்வு',
      'social.sentiment': 'உணர்ச்சி',
      'social.trending': 'பிரபலமான முக்கிய சொற்கள்',
      'social.platforms': 'தளங்கள்',
      'social.hazardRelated': 'அபாயம் தொடர்பான',
      'social.positive': 'நேர்மறை',
      'social.negative': 'எதிர்மறை',
      'social.neutral': 'நடுநிலை',
      'social.panic': 'பீதி',
      'social.fear': 'பயம்',
      'social.awareness': 'விழிப்புணர்வு',
      
      // Analytics
      'analytics.title': 'பகுப்பாய்வு',
      'analytics.overview': 'கண்ணோட்டம்',
      'analytics.trends': 'போக்குகள்',
      'analytics.hotspots': 'சூடான இடங்கள்',
      'analytics.sentiment': 'உணர்ச்சி பகுப்பாய்வு',
      'analytics.keywords': 'முக்கிய சொல் பகுப்பாய்வு',
      'analytics.platforms': 'தள பகுப்பாய்வு',
      
      // Profile
      'profile.title': 'சுயவிவரம்',
      'profile.personalInfo': 'தனிப்பட்ட தகவல்',
      'profile.preferences': 'விருப்பத்தேர்வுகள்',
      'profile.changePassword': 'கடவுச்சொல் மாற்று',
      'profile.currentPassword': 'தற்போதைய கடவுச்சொல்',
      'profile.newPassword': 'புதிய கடவுச்சொல்',
      'profile.confirmNewPassword': 'புதிய கடவுச்சொல்லை உறுதிப்படுத்து',
      'profile.updateSuccess': 'சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது',
      'profile.updateError': 'சுயவிவரம் புதுப்பிக்க முடியவில்லை',
      'profile.passwordSuccess': 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது',
      'profile.passwordError': 'கடவுச்சொல் மாற்ற முடியவில்லை',
      
      // Users
      'users.title': 'பயனர்கள்',
      'users.allUsers': 'அனைத்து பயனர்கள்',
      'users.activeUsers': 'செயலில் உள்ள பயனர்கள்',
      'users.role': 'பங்கு',
      'users.status': 'நிலை',
      'users.lastLogin': 'கடைசி உள்நுழைவு',
      'users.createdAt': 'உருவாக்கப்பட்டது',
      
      // Map
      'map.title': 'வரைபடக் காட்சி',
      'map.zoomIn': 'பெரிதாக்கு',
      'map.zoomOut': 'சிறிதாக்கு',
      'map.reset': 'காட்சியை மீட்டமை',
      'map.layers': 'அடுக்குகள்',
      'map.satellite': 'செயற்கைக்கோள்',
      'map.street': 'தெரு',
      'map.terrain': 'நிலப்பரப்பு',
      
      // Errors
      'error.notFound': 'பக்கம் கிடைக்கவில்லை',
      'error.unauthorized': 'அனுமதியற்ற அணுகல்',
      'error.forbidden': 'அணுகல் தடைசெய்யப்பட்டது',
      'error.serverError': 'சர்வர் பிழை',
      'error.networkError': 'நெட்வொர்க் பிழை',
      'error.validationError': 'சரிபார்ப்பு பிழை',
      
      // Validation
      'validation.required': 'இந்த புலம் தேவை',
      'validation.email': 'சரியான மின்னஞ்சலை உள்ளிடவும்',
      'validation.password': 'கடவுச்சொல் குறைந்தது 6 எழுத்துகளாக இருக்க வேண்டும்',
      'validation.passwordMatch': 'கடவுச்சொற்கள் பொருந்தவில்லை',
      'validation.phone': 'சரியான தொலைபேசி எண்ணை உள்ளிடவும்',
      'validation.minLength': 'குறைந்தபட்ச நீளம் {{min}} எழுத்துகள்',
      'validation.maxLength': 'அதிகபட்ச நீளம் {{max}} எழுத்துகள்',
    }
  }
};

// Initialize i18n
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    
    interpolation: {
      escapeValue: false,
    },
    
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

// Create context
const LanguageContext = createContext();

// Language provider component
export const LanguageProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language || 'en');

  useEffect(() => {
    const handleLanguageChange = (lng) => {
      setCurrentLanguage(lng);
    };

    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    setCurrentLanguage(lng);
  };

  const getAvailableLanguages = () => {
    return [
      { code: 'en', name: 'English', nativeName: 'English' },
      { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
      { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
    ];
  };

  const getCurrentLanguageInfo = () => {
    const languages = getAvailableLanguages();
    return languages.find(lang => lang.code === currentLanguage) || languages[0];
  };

  const value = {
    currentLanguage,
    changeLanguage,
    getAvailableLanguages,
    getCurrentLanguageInfo,
    t: i18n.t,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook to use language context
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export default LanguageContext;
