import { Platform } from 'react-native';

// ============================================
// APP CONSTANTS
// ============================================

export const APP_NAME = 'SpeakVN Journey';
export const APP_VERSION = '1.0.0';

// ASR Speech-to-Text URL (deprecated, now using centralized evaluate-pronunciation backend pipeline)
// export const ASR_BASE_URL = 'https://nguyenductuan-speak-journey-vn.hf.space/api/v1/transcribe';

// ============================================
// REGIONS
// ============================================

export const REGIONS = {
  north: {
    id: 'north' as const,
    name: 'Miền Bắc',
    nameEn: 'Giọng Hà Nội & phía Bắc',
    color: '#4A90E2',
    icon: '🏔️',
  },
  central: {
    id: 'central' as const,
    name: 'Miền Trung',
    nameEn: 'Giọng Huế, Đà Nẵng & miền Trung',
    color: '#F5A623',
    icon: '🌊',
  },
  south: {
    id: 'south' as const,
    name: 'Miền Nam',
    nameEn: 'Giọng Sài Gòn & miền Nam',
    color: '#7ED321',
    icon: '🌴',
  },
} as const;

// ============================================
// PRONUNCIATION PAIRS
// ============================================

export const PRONUNCIATION_PAIRS = {
  'n-l': {
    id: 'n-l' as const,
    name: 'N/L',
    description: 'Phân biệt phụ âm N và L',
    commonErrors: ['năm/lăm', 'nồi/lồi', 'nắng/lắng'],
  },
  's-x': {
    id: 's-x' as const,
    name: 'S/X',
    description: 'Phân biệt phụ âm S và X',
    commonErrors: ['sáng/xáng', 'sửa/xửa', 'sạch/xạch'],
  },
  'd-gi-r': {
    id: 'd-gi-r' as const,
    name: 'D/GI/R',
    description: 'Phân biệt phụ âm D, GI và R',
    commonErrors: ['dạ/giạ/rạ', 'dỗi/giỗi/rỗi'],
  },
  'tr-ch': {
    id: 'tr-ch' as const,
    name: 'TR/CH',
    description: 'Phân biệt phụ âm TR và CH',
    commonErrors: ['trời/chời', 'trẻ/chẻ', 'trắng/chắng'],
  },
} as const;

// ============================================
// DIFFICULTY LEVELS
// ============================================

export const DIFFICULTY = {
  easy: {
    id: 'easy' as const,
    name: 'Dễ',
    color: '#7ED321',
    minScore: 70,
  },
  medium: {
    id: 'medium' as const,
    name: 'Trung bình',
    color: '#F5A623',
    minScore: 80,
  },
  hard: {
    id: 'hard' as const,
    name: 'Khó',
    color: '#D0021B',
    minScore: 90,
  },
} as const;

// ============================================
// GAME SETTINGS
// ============================================

export const GAME_CONFIG = {
  MAX_RECORDING_DURATION: 5000, // 5 seconds
  MIN_RECORDING_DURATION: 1000, // 1 second
  FEEDBACK_DELAY: 500, // ms
  STAR_THRESHOLDS: {
    3: 90, // 3 stars: 90%+
    2: 70, // 2 stars: 70-89%
    1: 50, // 1 star: 50-69%
  },
  WORDS_PER_LEVEL: 5,
  SENTENCES_PER_LEVEL: 3,
} as const;

// ============================================
// API ENDPOINTS
// ============================================

const getApiBaseUrl = () => {
  // 1. If explicitly defined in environment variables, use that
  if (process.env.EXPO_PUBLIC_API_URL) {
    // If it's a deployed/remote backend (like on Cloud Run), use it directly
    if (process.env.EXPO_PUBLIC_API_URL.includes('.run.app') || process.env.EXPO_PUBLIC_API_URL.includes('https://')) {
      return process.env.EXPO_PUBLIC_API_URL;
    }

    // If we are on Web and accessing via localhost, rewrite the local IP backend URL to localhost
    // to avoid CORS and networking errors in the web browser
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocalHost && !process.env.EXPO_PUBLIC_API_URL.includes('localhost') && !process.env.EXPO_PUBLIC_API_URL.includes('127.0.0.1')) {
        const match = process.env.EXPO_PUBLIC_API_URL.match(/^(https?:\/\/)[^\/:]+(:\d+)?(.*)$/);
        if (match) {
          const protocol = match[1];
          const port = match[2] || '';
          const path = match[3] || '';
          return `${protocol}localhost${port}${path}`;
        }
      }
    }
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. If in web platform, use current location
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:8082/api/v1`;
  }

  // 3. If in development, dynamically resolve host IP for local BE
  if (__DEV__) {
    try {
      const Constants = require('expo-constants').default;
      const hostUri = Constants.expoConfig?.hostUri;
      if (hostUri) {
        const ip = hostUri.split(':')[0];
        if (ip && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
          return `http://${ip}:8082/api/v1`;
        }
      }
    } catch (e) {}
    // Fallback to current machine local IP 192.168.1.252
    return 'http://192.168.1.252:8082/api/v1';
  }

  // 4. Default to deployed backend URL for production/release builds
  return 'https://speakvn-backend-670338943429.asia-southeast1.run.app/api/v1';
};

export const API_ENDPOINTS = {
  BASE_URL: getApiBaseUrl(),
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
  },
  GAME: {
    LEVELS: '/game/levels',
    START_SESSION: '/game/session/start',
    SUBMIT_ATTEMPT: '/game/session/attempt',
    END_SESSION: '/game/session/end',
  },
  AI: {
    ANALYZE: '/ai/analyze',
    PRONUNCIATION: '/ai/pronunciation',
  },
  USER: {
    PROGRESS: '/user/progress',
    ACHIEVEMENTS: '/user/achievements',
    LEADERBOARD: '/user/leaderboard',
  },
} as const;

// ============================================
// STORAGE KEYS
// ============================================

export const STORAGE_KEYS = {
  USER: '@speakvn:user',
  USER_PROGRESS: '@speakvn:user_progress',
  SETTINGS: '@speakvn:settings',
  ACHIEVEMENTS: '@speakvn:achievements',
  ONBOARDING_COMPLETE: '@speakvn:onboarding_complete',
  ACCESS_TOKEN: '@speakvn:access_token',
  REFRESH_TOKEN: '@speakvn:refresh_token',
  REMEMBERED_CREDENTIALS: '@speakvn:remembered_credentials',
} as const;

// ============================================
// COLORS (Brand Colors)
// ============================================

export const COLORS = {
  primary: '#49B6E5',
  secondary: '#263D5B',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  error: '#DC2626',
  surface: '#FFFFFF',
  text: '#111827',
  textSecondary: '#4B5563',
  border: '#1F2937', // Darker borders for doodle style
  background: '#FBF6EF', // Soft cream background
  // Region colors
  north: '#49B6E5',
  central: '#D97706',
  south: '#16A34A',
} as const;

// ============================================
// ANIMATIONS
// ============================================

export const ANIMATIONS = {
  DURATION: {
    SHORT: 200,
    MEDIUM: 300,
    LONG: 500,
  },
  EASING: {
    EASE_OUT: 'ease-out',
    EASE_IN: 'ease-in',
    EASE_IN_OUT: 'ease-in-out',
  },
} as const;

