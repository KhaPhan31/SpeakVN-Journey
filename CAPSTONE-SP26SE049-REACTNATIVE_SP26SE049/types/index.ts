// ============================================
// CORE TYPES & INTERFACES
// ============================================

export type Region = 'north' | 'central' | 'south';

export type PronunciationPair = 'n-l' | 's-x' | 'd-gi-r' | 'tr-ch';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameMode = 'word-challenge' | 'sentence-completion' | 'conversation';

export type StarRating = 0 | 1 | 2 | 3;

// ============================================
// USER & AUTH
// ============================================

export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  region?: Region;
  createdAt: Date;
  hasDoneEntryTest?: boolean;
}

export interface UserProgress {
  userId: string;
  completedLevels: string[];
  totalStars: number;
  currentLevel: string;
  streak: number;
  achievements: string[];
}

// ============================================
// GAME STRUCTURE
// ============================================

export interface GameRegion {
  id: Region;
  name: string;
  nameEn: string;
  levels: Level[];
  unlocked: boolean;
}

export interface Level {
  id: string;
  region: Region;
  number: number;
  name: string;
  pronunciationPair: PronunciationPair;
  difficulty: Difficulty;
  words: Word[];
  unlocked: boolean;
  stars: StarRating;
  bestScore?: number;
}

export interface Word {
  id: string;
  text: string;
  phonetic: string;
  audioUrl?: string;
  region: Region;
  pair: PronunciationPair;
}

// ============================================
// GAME SESSION
// ============================================

export interface GameSession {
  id: string;
  levelId: string;
  mode: GameMode;
  startTime: Date;
  endTime?: Date;
  score: number;
  stars: StarRating;
  attempts: GameAttempt[];
}

export interface GameAttempt {
  id: string;
  wordId: string;
  audioUrl: string;
  pronunciationScore: number;
  accuracy: number;
  feedback: PronunciationFeedback;
  timestamp: Date;
}

export interface PronunciationFeedback {
  overallScore: number; // 0-100
  accuracy: number; // 0-100
  toneAccuracy: number; // 0-100
  detectedErrors: string[];
  suggestions: string[];
  isCorrect: boolean;
}

// ============================================
// AI RESPONSE
// ============================================

export interface AIAnalysisResult {
  transcription: string;
  pronunciationScore: number;
  phonemeAccuracy: {
    [key: string]: number;
  };
  detectedAccent?: Region;
  errors: PronunciationError[];
  suggestions: string[];
}

export interface PronunciationError {
  type: 'consonant' | 'tone' | 'vowel';
  expected: string;
  detected: string;
  position: number;
  severity: 'low' | 'medium' | 'high';
}

// ============================================
// ACHIEVEMENTS
// ============================================

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'progress' | 'streak' | 'accuracy' | 'social';
  unlocked: boolean;
  unlockedAt?: Date;
  progress: number;
  target: number;
}

// ============================================
// API RESPONSES
// ============================================

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================
// NAVIGATION
// ============================================

export type RootStackParamList = {
  '(tabs)': undefined;
  '(auth)': undefined;
  'game/level-select': { regionId: Region };
  'game/word-challenge': { levelId: string };
  'game/sentence-completion': { levelId: string };
  'game/feedback': { sessionId: string };
  modal: undefined;
};

