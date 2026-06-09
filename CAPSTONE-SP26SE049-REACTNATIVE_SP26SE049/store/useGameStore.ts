import { storageService } from '@/services/storage';
import { GameSession, Level, User, UserProgress } from '@/types';
import { create } from 'zustand';
import { consentStore } from './useConsentStore';

// ============================================
// GAME STORE
// ============================================

interface GameState {
  // User
  user: User | null;
  userProgress: UserProgress | null;
  
  // Game State
  currentLevel: Level | null;
  currentSession: GameSession | null;
  
  // Actions
  setUser: (user: User | null) => Promise<void>;
  setUserProgress: (progress: UserProgress) => Promise<void>;
  setCurrentLevel: (level: Level | null) => void;
  setCurrentSession: (session: GameSession | null) => void;
  
  // Initialize
  initialize: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial state
  user: null,
  userProgress: null,
  currentLevel: null,
  currentSession: null,

  // Actions
  setUser: async (user) => {
    if (user) {
      await storageService.saveUser(user);
    } else {
      await storageService.removeUser();
    }
    set({ user });
  },

  setUserProgress: async (progress) => {
    await storageService.saveUserProgress(progress);
    set({ userProgress: progress });
  },

  setCurrentLevel: (level) => {
    set({ currentLevel: level });
  },

  setCurrentSession: (session) => {
    set({ currentSession: session });
  },

  initialize: async () => {
    try {
      const user = await storageService.getUser();
      const progress = await storageService.getUserProgress();
      
      set({
        user,
        userProgress: progress,
      });
    } catch (error) {
      console.error('Error initializing store:', error);
    }
  },

  logout: async () => {
    await storageService.removeUser();
    await storageService.removeTokens();
    await storageService.saveUserProgress({
      userId: '',
      completedLevels: [],
      totalStars: 0,
      currentLevel: '',
      streak: 0,
      achievements: [],
    });
    
    // Reset session-scoped consent so the user is prompted again after next login
    consentStore.reset();

    set({
      user: null,
      userProgress: null,
      currentLevel: null,
      currentSession: null,
    });
  },
}));

