import { AIAnalysisResult, APIResponse, PronunciationFeedback } from '@/types';
import { API_ENDPOINTS } from '@/utils/constants';

// ============================================
// API SERVICE
// ============================================

class APIService {
  private baseURL: string;
  private candidates: string[] = [];
  private activeURLResolved: boolean = false;
  private isRefreshing = false;
  private refreshPromise: Promise<string | null> | null = null;

  constructor() {
    this.baseURL = API_ENDPOINTS.BASE_URL;

    // Attempt to extract dynamic IP from expo-constants
    let dynamicHostIp: string | null = null;
    try {
      const Constants = require('expo-constants').default;
      const hostUri = Constants.expoConfig?.hostUri;
      if (hostUri) {
        const ip = hostUri.split(':')[0];
        if (ip && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
          dynamicHostIp = ip;
        }
      }
    } catch (e) {}

    // Both IP addresses plus emulators
    this.candidates = [
      ...(dynamicHostIp ? [`http://${dynamicHostIp}:8082/api/v1`] : []),
      'http://192.168.1.252:8082/api/v1',
      'http://10.88.54.33:8082/api/v1',
      'http://192.168.1.251:8082/api/v1',
      'http://10.0.2.2:8082/api/v1',
      'http://127.0.0.1:8082/api/v1',
      'http://localhost:8082/api/v1'
    ];
  }

  getBaseURL(): string {
    return this.baseURL;
  }

  private async resolveBaseURL(): Promise<string> {
    if (this.activeURLResolved) {
      return this.baseURL;
    }

    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const cached = await AsyncStorage.getItem('speakvn_active_api_url');
      if (cached) {
        // Test if the cached URL still works
        const works = await this.testConnection(cached);
        if (works) {
          this.baseURL = cached;
          this.activeURLResolved = true;
          return this.baseURL;
        } else {
          // If cached URL doesn't work, clear it
          await AsyncStorage.removeItem('speakvn_active_api_url');
        }
      }
    } catch (e) {}

    const isCurrentWorking = await this.testConnection(this.baseURL);
    if (isCurrentWorking) {
      this.activeURLResolved = true;
      return this.baseURL;
    }

    for (const candidate of this.candidates) {
      if (candidate === this.baseURL) continue;
      const works = await this.testConnection(candidate);
      if (works) {
        this.baseURL = candidate;
        this.activeURLResolved = true;
        try {
          const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
          await AsyncStorage.setItem('speakvn_active_api_url', candidate);
        } catch (e) {}
        console.log('Switched API Base URL to working candidate:', candidate);
        return this.baseURL;
      }
    }

    this.activeURLResolved = true;
    return this.baseURL;
  }

  private async testConnection(url: string): Promise<boolean> {
    try {
      // Allow longer timeout for cloud/production backend to support cold-starts
      const isCloudUrl = url.startsWith('https://');
      const timeoutMs = isCloudUrl ? 6000 : 1500;

      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(`${url}/users/me`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(id);

      // Verify that the response is actually JSON, preventing false positives from web servers/bundlers
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return res.status >= 100 && res.status < 600;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  // ============================================
  // HTTP METHODS
  // ============================================

  private async refreshTokenFlow(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const { storageService } = await import('./storage');
        const refreshToken = await storageService.getRefreshToken();
        if (!refreshToken) {
          console.warn('[APIService] No refresh token found in storage.');
          return null;
        }

        const activeBase = await this.resolveBaseURL();
        const url = `${activeBase}/auth/refresh`;

        console.log('[APIService] Attempting to refresh token...');
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
          console.error('[APIService] Refresh token API response not OK:', response.status);
          return null;
        }

        const data = await response.json();
        const result = data?.data ?? data;
        const newAccessToken = result?.accessToken;
        const newRefreshToken = result?.refreshToken;

        if (newAccessToken) {
          console.log('[APIService] Refresh token successful.');
          await storageService.saveTokens(newAccessToken, newRefreshToken || refreshToken);
          return newAccessToken;
        }

        console.error('[APIService] Refresh response is missing newAccessToken:', data);
        return null;
      } catch (error) {
        console.error('[APIService] Error refreshing token:', error);
        return null;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    try {
      const activeBase = await this.resolveBaseURL();
      const url = `${activeBase}${endpoint}`;
      
      // Get token for authentication
      const { storageService } = await import('./storage');
      const token = await storageService.getAccessToken();
      
      let response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          ...options.headers,
        },
      });

      // Safe JSON parsing: check content-type before parsing
      let contentType = response.headers.get('content-type');
      let data: any = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error('Non-JSON response from API:', text.substring(0, 200));
        throw new Error(`Máy chủ phản hồi không đúng định dạng (HTML). Mã lỗi: ${response.status}`);
      }

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired or unauthorized
          console.log('[APIService] Caught 401. Attempting to refresh token...');
          const newToken = await this.refreshTokenFlow();
          if (newToken) {
            console.log('[APIService] Retrying original request with new token:', endpoint);
            const retryResponse = await fetch(url, {
              ...options,
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${newToken}`,
                ...options.headers,
              },
            });
            
            let retryData: any = null;
            const retryContentType = retryResponse.headers.get('content-type');
            if (retryContentType && retryContentType.includes('application/json')) {
              retryData = await retryResponse.json();
            } else {
              const text = await retryResponse.text();
              console.error('[APIService] Non-JSON retry response:', text.substring(0, 200));
              throw new Error(`Máy chủ phản hồi không đúng định dạng (HTML). Mã lỗi: ${retryResponse.status}`);
            }

            if (retryResponse.ok) {
              const resultData = retryData?.data ?? retryData;
              return {
                success: true,
                data: resultData,
              };
            }
            
            response = retryResponse;
            data = retryData;
          } else {
            console.warn('[APIService] Refresh failed or not possible, logging out.');
            const { useGameStore } = await import('@/store/useGameStore');
            const { router } = await import('expo-router');
            
            await useGameStore.getState().logout();
            
            // Use setTimeout to ensure state is cleared before routing
            setTimeout(() => {
              router.replace('/(auth)/login');
            }, 0);
          }
        }
        
        // Handle backend error format
        if (response && !response.ok) {
          let errorMessage = data?.message || `HTTP error! status: ${response.status}`;
          if (data?.errors && typeof data.errors === 'object') {
            const errorList: string[] = [];
            for (const [key, value] of Object.entries(data.errors)) {
              if (Array.isArray(value)) {
                errorList.push(...value);
              } else if (typeof value === 'string') {
                errorList.push(value);
              }
            }
            if (errorList.length > 0) {
              errorMessage = errorList.join('\n');
            }
          }
          throw new Error(errorMessage);
        }
      }

      // Backend usually wraps data in a 'data' field or returns it directly
      const resultData = data?.data ?? data;

      return {
        success: true,
        data: resultData,
      };
    } catch (error) {
      console.error('API request error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================
  // AUTH ENDPOINTS
  // ============================================

  async login(email: string, password: string): Promise<APIResponse<any>> {
    return this.request(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(userData: any): Promise<APIResponse<any>> {
    return this.request(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async verifyEmail(email: string, code: string): Promise<APIResponse<any>> {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  }

  async resendVerification(email: string): Promise<APIResponse<any>> {
    return this.request('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async forgotPassword(email: string): Promise<APIResponse<any>> {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(email: string, resetCode: string, newPassword: string): Promise<APIResponse<any>> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, resetCode, newPassword }),
    });
  }

  async socialLogin(provider: string, token: string): Promise<APIResponse<any>> {
    return this.request('/auth/social-login', {
      method: 'POST',
      body: JSON.stringify({ provider, token }),
    });
  }

  async logout(refreshToken: string): Promise<APIResponse<any>> {
    return this.request(API_ENDPOINTS.AUTH.LOGOUT, {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  // ============================================
  // LEARNER ENDPOINTS
  // ============================================

  async getMe(): Promise<APIResponse<any>> {
    return this.request('/users/me');
  }

  async changePassword(passwordData: any): Promise<APIResponse<any>> {
    return this.request('/users/password', {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    });
  }


  async getDialects(): Promise<APIResponse<any[]>> {
    return this.request('/dialects');
  }

  async getLevels(dialectId: string): Promise<APIResponse<any[]>> {
    return this.request(`/levels?dialectId=${dialectId}`);
  }

  async getQuizzesByLevel(levelId: string): Promise<APIResponse<any>> {
    return this.request(`/levels/${levelId}/progress`);
  }

  async getMailbox(): Promise<APIResponse<any[]>> {
    return this.request('/users/mailbox');
  }

  async getQuiz(quizId: string): Promise<APIResponse<any>> {
    return this.request(`/users/quizzes/${quizId}`);
  }

  async getChallenges(quizId: string): Promise<APIResponse<any[]>> {
    return this.request(`/users/quizzes/${quizId}/challenges`);
  }

  async completeQuiz(quizId: string, payload: any): Promise<APIResponse<any>> {
    return this.request(`/quizzes/${quizId}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getNextQuizInChapter(chapterId: string, currentQuizId: string): Promise<APIResponse<any>> {
    try {
      const res = await this.request<any[]>(`/users/levels/${chapterId}/quizzes`);
      if (res.success && Array.isArray(res.data)) {
        const sorted = [...res.data].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        const currentIdx = sorted.findIndex(q => q.id === currentQuizId);
        if (currentIdx !== -1 && currentIdx + 1 < sorted.length) {
          return { success: true, data: sorted[currentIdx + 1] };
        }
      }
      return { success: false, error: 'No next quiz' };
    } catch (err) {
      return { success: false, error: 'Failed to find next quiz' };
    }
  }

  // ============================================
  // DAILY CHALLENGES
  // ============================================

  async getDailyChallenges(): Promise<APIResponse<any[]>> {
    return this.request('/daily-challenges');
  }

  async getCompletedDailyChallenges(): Promise<APIResponse<string[]>> {
    return this.request('/daily-challenges/completed');
  }

  // ============================================
  // ENTRY TEST
  // ============================================



  async getErrorTags(): Promise<APIResponse<any[]>> {
    return this.request('/public/error-tags');
  }

  async aiFeedback(payload: {
    transcribedText: string;
    targetText: string;
    challengeId: string | null;
    dialect: string;
    consentGiven: boolean;
    asrProcessingTimeMs: number;
  }): Promise<APIResponse<any>> {
    return this.request('/ai/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }



  // ============================================
  // LEADERBOARD
  // ============================================

  async getGlobalLeaderboard(): Promise<APIResponse<any>> {
    return this.request('/leaderboards/global?period=ALL_TIME&sortBy=TOTAL_STARS');
  }

  async getRegionalLeaderboard(region: string): Promise<APIResponse<any>> {
    return this.request(`/leaderboards/region/${region}?period=ALL_TIME&sortBy=TOTAL_STARS`);
  }

  // ============================================
  // WEEKLY TOURNAMENTS
  // ============================================

  async getActiveTournament(): Promise<APIResponse<any>> {
    return this.request('/tournaments/active');
  }

  async getActiveTournamentLeaderboard(): Promise<APIResponse<any[]>> {
    return this.request('/tournaments/active/leaderboard');
  }

  async getTournamentHistory(): Promise<APIResponse<any[]>> {
    return this.request('/tournaments/history');
  }

  async submitTournamentScore(challengeId: string, score: number): Promise<APIResponse<any>> {
    return this.request('/tournaments/submit', {
      method: 'POST',
      body: JSON.stringify({ challengeId, score }),
    });
  }

  // ============================================================
  // FRIENDS
  // ============================================

  async getFriends(): Promise<APIResponse<any[]>> {
    return this.request('/friends');
  }

  async getPendingFriendRequests(): Promise<APIResponse<any[]>> {
    return this.request('/friends/requests/pending');
  }

  async getSentFriendRequests(): Promise<APIResponse<any[]>> {
    return this.request('/friends/requests/sent');
  }

  async searchFriends(query: string): Promise<APIResponse<any[]>> {
    return this.request(`/friends/search?query=${encodeURIComponent(query)}`);
  }

  async sendFriendRequest(addresseeId: string): Promise<APIResponse<any>> {
    return this.request('/friends/request', {
      method: 'POST',
      body: JSON.stringify({ addresseeId }),
    });
  }

  async acceptFriendRequest(friendshipId: string): Promise<APIResponse<any>> {
    return this.request(`/friends/${friendshipId}/accept`, { method: 'PUT' });
  }

  async declineFriendRequest(friendshipId: string): Promise<APIResponse<any>> {
    return this.request(`/friends/${friendshipId}/decline`, { method: 'PUT' });
  }

  async unfriend(friendshipId: string): Promise<APIResponse<any>> {
    return this.request(`/friends/${friendshipId}`, { method: 'DELETE' });
  }

  async blockUser(friendshipId: string): Promise<APIResponse<any>> {
    return this.request(`/friends/${friendshipId}/block`, { method: 'PUT' });
  }

  async getFriendProfile(userId: string): Promise<APIResponse<any>> {
    return this.request(`/friends/${userId}/profile`);
  }

  // ============================================
  // CHAT
  // ============================================

  async getChatHistory(friendId: string): Promise<APIResponse<any[]>> {
    return this.request(`/chat/history/${friendId}`);
  }

  async getUnreadCounts(): Promise<APIResponse<Record<string, number>>> {
    return this.request('/chat/unread');
  }

  async sendChatMessage(recipientId: string, content: string): Promise<APIResponse<any>> {
    return this.request('/chat/send', {
      method: 'POST',
      body: JSON.stringify({ recipientId, content }),
    });
  }

  // ============================================
  // ACHIEVEMENTS / BADGES
  // ============================================

  async getBadgeCatalog(): Promise<APIResponse<any[]>> {
    return this.request('/public/badges/catalog');
  }

  async getMyBadges(): Promise<APIResponse<any[]>> {
    return this.request('/learner/my-badges');
  }

  // ============================================
  // ENTRY TEST
  // ============================================

  async getPlacementSet(region?: string): Promise<APIResponse<any[]>> {
    const q = region ? `?region=${region}` : '';
    return this.request(`/test/placement-set${q}`);
  }

  async analyzeEntryTestStep(questionId: string, audioUri: string): Promise<APIResponse<any>> {
    try {
      const url = `${this.baseURL}/test/analyze-step`;
      const { storageService } = await import('./storage');
      const token = await storageService.getAccessToken();
      const { Platform } = await import('react-native');
      const fd = new FormData();
      fd.append('questionId', questionId);
      if (Platform.OS === 'web') {
        const audioRes = await fetch(audioUri);
        const blob = await audioRes.blob();
        fd.append('file', blob, 'step.webm');
      } else {
        fd.append('file', { uri: audioUri, type: 'audio/webm', name: 'step.webm' } as any);
      }
      const res = await fetch(url, {
        method: 'POST',
        body: fd,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const data = await res.json();
      return { success: res.ok, data: data?.data ?? data };
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  }

  async finishEntryTest(stepResults: any[]): Promise<APIResponse<any>> {
    return this.request('/test/finish', { method: 'POST', body: JSON.stringify(stepResults) });
  }

  // ============================================
  // DAILY CHALLENGES (overwrite with URI support)
  // ============================================

  async submitDailyChallenge(challengeId: string, audioUri: string, dialect: string = 'NAM'): Promise<APIResponse<any>> {
    try {
      const url = `${this.baseURL}/daily-challenges/${challengeId}/submit`;
      const { storageService } = await import('./storage');
      const token = await storageService.getAccessToken();
      const { Platform } = await import('react-native');
      const fd = new FormData();
      
      if (Platform.OS === 'web') {
        const audioRes = await fetch(audioUri);
        const blob = await audioRes.blob();
        fd.append('audio', blob, 'challenge.webm');
      } else {
        fd.append('audio', { uri: audioUri, type: 'audio/webm', name: 'challenge.webm' } as any);
      }
      
      fd.append('dialect', dialect);
      const res = await fetch(url, {
        method: 'POST',
        body: fd,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const data = await res.json();
      return { success: res.ok, data: data?.data ?? data };
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  }

  // ============================================
  // LEVELS & QUIZZES (User endpoints)
  // ============================================

  async getLevelsByDialect(dialectId: string): Promise<APIResponse<any[]>> {
    return this.request(`/dialects/${dialectId}/levels`);
  }


  async getLevelProgress(levelId: string): Promise<APIResponse<any>> {
    return this.request(`/levels/${levelId}/progress`);
  }

  async getMyCustomPath(): Promise<APIResponse<any>> {
    return this.request('/learner/custom-path');
  }

  async submitCustomPathProgress(quizId: string, score: number): Promise<APIResponse<any>> {
    return this.request(`/learner/custom-path/quizzes/${quizId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ score }),
    });
  }

  // ============================================
  // PROFILE
  // ============================================

  async updateProfile(data: {
    fullName?: string;
    phone?: string;
    region?: string;
    avatar?: string;
    avatar_url?: string;
  }): Promise<APIResponse<any>> {
    return this.request('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getUserProgress(): Promise<APIResponse<any>> {
    return this.request('/users/me/progress');
  }

  // ============================================
  // USER FEEDBACK ENDPOINTS
  // ============================================

  async submitUserFeedback(data: {
    category: string;
    title: string;
    content: string;
    screenshotUrl?: string;
  }): Promise<APIResponse<any>> {
    return this.request('/user-feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMyUserFeedbacks(): Promise<APIResponse<any[]>> {
    return this.request('/user-feedback/my');
  }

  async getCustomPath(): Promise<APIResponse<any>> {
    return this.request('/learner/custom-path');
  }

  // ============================================
  // AI ENDPOINTS
  // ============================================

  async getTTS(text: string, voice: string): Promise<APIResponse<any>> {
    return this.request('/ai/tts', {
      method: 'POST',
      body: JSON.stringify({ text, voice }),
    });
  }

  async explainQuizAnswer(payload: any): Promise<APIResponse<any>> {
    return this.request('/ai/explain-quiz-answer', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getSpeakingFeedback(payload: {
    transcribedText: string;
    targetText: string;
    challengeId?: string | null;
    dialect?: string;
    audioUrl?: string | null;
    consentGiven?: boolean;
    asrProcessingTimeMs?: number;
    asrScore?: number;
    wordDetails?: any[];
    recordId?: string | null;
  }): Promise<APIResponse<any>> {
    return this.request('/ai/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async analyzePronunciation(
    audioUri: string,
    targetText: string,
    region?: string,
    consentGiven?: boolean,
  ): Promise<APIResponse<any>> {
    try {
      const { storageService } = await import('./storage');
      const token = await storageService.getAccessToken();
      const { Platform } = await import('react-native');
      const fd = new FormData();
      if (Platform.OS === 'web') {
        const audioRes = await fetch(audioUri);
        const blob = await audioRes.blob();
        fd.append('audio', blob, 'recording.webm');
      } else {
        fd.append('audio', {
          uri: audioUri,
          type: 'audio/webm',
          name: 'recording.webm',
        } as any);
      }
      fd.append('targetText', targetText);
      if (region) {
        fd.append('dialect', region);
      }
      // Pass consent so backend decides whether to upload to Cloudinary
      fd.append('consentGiven', consentGiven ? 'true' : 'false');

      const res = await fetch(`${this.baseURL}/ai/evaluate-pronunciation`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: fd
      });
      const data = await res.json();
      return { success: res.ok, data: data?.data ?? data };
    } catch (error: any) {
      console.error('analyzePronunciation error:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // MOCK IMPLEMENTATIONS (for development)
  // ============================================

  private async mockAnalyzePronunciation(
    targetWord: string
  ): Promise<APIResponse<AIAnalysisResult>> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Mock analysis result
    const mockScore = Math.random() * 30 + 70; // 70-100

    return {
      success: true,
      data: {
        transcription: targetWord,
        pronunciationScore: mockScore,
        phonemeAccuracy: {
          [targetWord]: mockScore,
        },
        errors: mockScore < 85 ? [
          {
            type: 'consonant' as const,
            expected: targetWord[0],
            detected: targetWord[0],
            position: 0,
            severity: 'low' as const,
          },
        ] : [],
        suggestions: mockScore < 85 ? [
          `Hãy chú ý phát âm rõ ràng hơn`,
          `Luyện tập thêm với từ "${targetWord}"`,
        ] : [],
      },
    };
  }

  async getPronunciationFeedback(
    audioUri: string,
    targetWord: string
  ): Promise<APIResponse<PronunciationFeedback>> {
    try {
      const analysisResult = await this.analyzePronunciation(audioUri, targetWord);
      
      if (!analysisResult.success || !analysisResult.data) {
        throw new Error('Failed to analyze pronunciation');
      }

      const { pronunciationScore, errors, suggestions } = analysisResult.data;

      const feedback: PronunciationFeedback = {
        overallScore: pronunciationScore,
        accuracy: pronunciationScore,
        toneAccuracy: pronunciationScore * 0.9, // Mock tone accuracy
        detectedErrors: errors.map((e: any) => e.type),
        suggestions,
        isCorrect: pronunciationScore >= 85,
      };

      return {
        success: true,
        data: feedback,
      };
    } catch (error) {
      console.error('Error getting pronunciation feedback:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================
  // MINIGAMES
  // ============================================

  async getMinigameWordChallenges(pairType: string): Promise<APIResponse<any[]>> {
    try {
      const res = await this.request<any[]>(`/minigames/word-challenges?pairType=${pairType}`);
      if (res.success && res.data && res.data.length > 0) {
        return res;
      }
      throw new Error('Empty API data');
    } catch (error) {
      console.warn('Word challenges API failed, using fallback mock data:', error);
      const fallback = MOCK_WORD_CHALLENGES[pairType] || MOCK_WORD_CHALLENGES.N_L;
      return { success: true, data: fallback };
    }
  }

  async getMinigameSentenceCompletions(pairType: string): Promise<APIResponse<any[]>> {
    try {
      const res = await this.request<any[]>(`/minigames/sentence-completions?pairType=${pairType}`);
      if (res.success && res.data && res.data.length > 0) {
        return res;
      }
      throw new Error('Empty API data');
    } catch (error) {
      console.warn('Sentence completions API failed, using fallback mock data:', error);
      const fallback = MOCK_SENTENCE_COMPLETIONS[pairType] || MOCK_SENTENCE_COMPLETIONS.N_L;
      return { success: true, data: fallback };
    }
  }

  async sendMinigameConversation(pairType: string, message: string, history: any[]): Promise<APIResponse<{ reply: string }>> {
    try {
      const res = await this.request<{ reply: string }>('/minigames/conversation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pairType, message, history }),
      });
      if (res.success && res.data) {
        return res;
      }
      throw new Error('Conversation API failed');
    } catch (error) {
      console.warn('Conversation API failed, using AI fallback reply:', error);
      
      let reply = 'Chào bạn! Mình cùng luyện nói tiếp nhé.';
      const msgLower = message.toLowerCase();
      
      if (pairType === 'N_L') {
        if (msgLower.includes('chợ') || msgLower.includes('mua') || msgLower.includes('nước mắm')) {
          reply = 'Dạ nước mắm truyền thống nồng nàn vị biển, nhà cô lúc nào cũng sẵn lòng bán cho cháu vài chai ngon nhất luôn nè!';
        } else if (msgLower.includes('đường') || msgLower.includes('nhà sách')) {
          reply = 'Nhà sách Nam Liên ngay lối rẽ kia nha cháu. Cháu đi thẳng năm mươi mét nữa rồi nhìn lên góc đường là thấy liền à.';
        } else {
          reply = 'Nghe nói nộm lòng lợn ngon tuyệt vời luôn đó, cháu có muốn nếm thử vài miếng cho nóng lòng không dạ?';
        }
      } else if (pairType === 'S_X') {
        if (msgLower.includes('xe đạp') || msgLower.includes('mua')) {
          reply = 'Xe đạp màu xanh xinh xắn này cực kỳ bền, đi rất êm xích luôn đó cháu. Cô có cả xe số xịn lắm nè!';
        } else if (msgLower.includes('thầy') || msgLower.includes('xin phép')) {
          reply = 'Thầy sẵn lòng đồng ý cho em nghỉ ngơi một lát, nhớ xem lại sách vở và học bài sâu sắc hơn nha em.';
        } else {
          reply = 'Buổi sáng hôm nay thật trong lành sảng khoái, ánh nắng soi sáng qua khe cửa sổ xua tan đi sương đêm.';
        }
      } else if (pairType === 'D_GI_R') {
        if (msgLower.includes('gia đình') || msgLower.includes('giới thiệu')) {
          reply = 'Gia đình mình có dì út rất duyên dáng, hay dạy em học làm đồ da thủ công và rán bánh chuối giòn rụm.';
        } else if (msgLower.includes('rừng') || msgLower.includes('đường')) {
          reply = 'Đường vào rừng dốc đứng và rậm rạp cây dừa nước, em đi nhớ cẩn thận rắn rết rình rập ven đường nha.';
        } else {
          reply = 'Thầy giáo dạy tiếng Việt rất dễ thương, giọng nói dịu dàng ấm áp rộn ràng cả lớp học luôn á.';
        }
      } else if (pairType === 'TR_CH') {
        if (msgLower.includes('trường') || msgLower.includes('học')) {
          reply = 'Trường học của em nằm ngay sau rặng tre xanh mát, có khu vui chơi cho trẻ em chạy nhảy cực kỳ rộng rãi.';
        } else if (msgLower.includes('trái cây') || msgLower.includes('chợ')) {
          reply = 'Chợ quê có bán đủ loại trái cây chín mọng tươi ngon như chôm chôm, măng cụt, chanh leo ngọt lịm tim luôn.';
        } else {
          reply = 'Các bạn trẻ nhỏ hay chạy nhảy tung tăng chơi trốn tìm, tiếng cười giòn giã làm chấn động cả xóm làng.';
        }
      }
      
      return { success: true, data: { reply } };
    }
  }

  async getMinigameMatchingPairs(pairType: string): Promise<APIResponse<any[]>> {
    try {
      const res = await this.request<any[]>(`/minigames/matching-pairs?pairType=${pairType}`);
      if (res.success && res.data && res.data.length > 0) {
        return res;
      }
      throw new Error('Empty API data');
    } catch (error) {
      console.warn('Matching pairs API failed, using fallback mock data:', error);
      const fallback = MOCK_PAIRS_FALLBACK[pairType] || MOCK_PAIRS_FALLBACK.N_L;
      return { success: true, data: fallback };
    }
  }

  async getMinigameWordGuess(pairType: string): Promise<APIResponse<any[]>> {
    try {
      const res = await this.request<any[]>(`/minigames/word-guess?pairType=${pairType}`);
      if (res.success && res.data && res.data.length > 0) {
        return res;
      }
      throw new Error('Empty API data');
    } catch (error) {
      console.warn('Word guess API failed, using fallback mock data:', error);
      const fallback = MOCK_WORDS_FALLBACK[pairType] || MOCK_WORDS_FALLBACK.N_L;
      return { success: true, data: fallback };
    }
  }

  async getMinigameScenarios(pairType: string): Promise<APIResponse<any[]>> {
    try {
      const res = await this.request<any[]>(`/minigames/scenarios?pairType=${pairType}`);
      if (res.success && res.data && res.data.length > 0) {
        return res;
      }
      throw new Error('Empty API data');
    } catch (error) {
      console.warn('Scenarios API failed, using fallback mock data:', error);
      const fallback = (MOCK_SCENARIOS_FALLBACK[pairType] || MOCK_SCENARIOS_FALLBACK.N_L).map(sc => ({
        questionData: { scenario: sc }
      }));
      return { success: true, data: fallback };
    }
  }
}

const MOCK_WORD_CHALLENGES: Record<string, any[]> = {
  N_L: [
    {
      id: 'wc1',
      pairType: 'N_L',
      type: 'MULTIPLE',
      prompt: 'Điền từ thích hợp vào câu: "Bé thích ăn quả ___ chua ngọt."',
      options: ['na', 'la'],
      correctIndex: 0,
      explanation: 'Quả na (hoặc quả mãng cầu) là loại quả có vị ngọt thơm ngon.'
    },
    {
      id: 'wc2',
      pairType: 'N_L',
      type: 'ARRANGE',
      targetWord: 'nắng',
      scrambledLetters: ['n', 'ắ', 'n', 'g'],
      hint: 'Ánh sáng ấm áp chiếu từ mặt trời.'
    },
    {
      id: 'wc3',
      pairType: 'N_L',
      type: 'MULTIPLE',
      prompt: 'Từ nào sau đây viết đúng chính tả?',
      options: ['lo lắng', 'no nắng'],
      correctIndex: 0,
      explanation: '"Lo lắng" là từ viết đúng chính tả tiếng Việt.'
    }
  ],
  S_X: [
    {
      id: 'wc4',
      pairType: 'S_X',
      type: 'MULTIPLE',
      prompt: 'Từ nào miêu tả đúng vẻ đẹp thiên nhiên?',
      options: ['xanh xao', 'xinh xắn'],
      correctIndex: 1,
      explanation: '"Xinh xắn" thể hiện nét đáng yêu, dễ thương.'
    },
    {
      id: 'wc5',
      pairType: 'S_X',
      type: 'ARRANGE',
      targetWord: 'sách',
      scrambledLetters: ['s', 'á', 'c', 'h'],
      hint: 'Vật dùng để đọc và lưu trữ kiến thức.'
    }
  ],
  D_GI_R: [
    {
      id: 'wc6',
      pairType: 'D_GI_R',
      type: 'MULTIPLE',
      prompt: 'Chọn từ đúng: "Hôm nay bà đi ___ lễ Phật."',
      options: ['dỗ', 'giỗ', 'rỗ'],
      correctIndex: 1,
      explanation: '"Giỗ" là ngày tưởng niệm người đã khuất.'
    },
    {
      id: 'wc7',
      pairType: 'D_GI_R',
      type: 'ARRANGE',
      targetWord: 'rừng',
      scrambledLetters: ['r', 'ừ', 'n', 'g'],
      hint: 'Nơi có nhiều cây cối rậm rạp và động vật hoang dã.'
    }
  ],
  TR_CH: [
    {
      id: 'wc8',
      pairType: 'TR_CH',
      type: 'MULTIPLE',
      prompt: 'Chọn từ đúng: "Em bé tinh nghịch làm ___ đồ chơi."',
      options: ['hỏng', 'tráo', 'chệch'],
      correctIndex: 0,
      explanation: 'Làm hỏng đồ chơi.'
    },
    {
      id: 'wc9',
      pairType: 'TR_CH',
      type: 'ARRANGE',
      targetWord: 'trẻ',
      scrambledLetters: ['t', 'r', 'ẻ'],
      hint: 'Người nhỏ tuổi, mầm non tương lai.'
    }
  ]
};

const MOCK_SENTENCE_COMPLETIONS: Record<string, any[]> = {
  N_L: [
    {
      id: 'sc1',
      pairType: 'N_L',
      sentence: 'Cây bàng rụng ___ vàng đầy sân.',
      options: ['lá', 'ná'],
      correctIndex: 0,
      context: 'Mùa thu lá vàng rụng',
      explanation: '"Lá" (lá cây) bắt đầu bằng phụ âm L.'
    },
    {
      id: 'sc2',
      pairType: 'N_L',
      sentence: 'Bố mua cho em chiếc ___ mới để che mưa.',
      options: ['nón', 'lón'],
      correctIndex: 0,
      context: 'Vật dụng đội đầu tránh mưa nắng',
      explanation: '"Nón" bắt đầu bằng N.'
    }
  ],
  S_X: [
    {
      id: 'sc3',
      pairType: 'S_X',
      sentence: 'Buổi ___ ông thường đi bộ trong công viên.',
      options: ['sáng', 'xáng'],
      correctIndex: 0,
      context: 'Thời gian bắt đầu một ngày mới',
      explanation: '"Sáng" (buổi sáng) bắt đầu bằng S.'
    },
    {
      id: 'sc4',
      pairType: 'S_X',
      sentence: 'Bé vẽ một chiếc lá màu ___ lục.',
      options: ['sanh', 'xanh'],
      correctIndex: 1,
      context: 'Màu sắc cơ bản của lá cây',
      explanation: '"Xanh" (xanh lá) bắt đầu bằng X.'
    }
  ],
  D_GI_R: [
    {
      id: 'sc5',
      pairType: 'D_GI_R',
      sentence: 'Mẹ mua cho bé một đôi ___ thể thao mới.',
      options: ['dày', 'giày', 'rày'],
      correctIndex: 1,
      context: 'Vật đi dưới chân',
      explanation: '"Giày" viết đúng chính tả bắt đầu bằng GI.'
    },
    {
      id: 'sc6',
      pairType: 'D_GI_R',
      sentence: 'Tiếng ___ thổi vi vu qua khe cửa.',
      options: ['dó', 'gió', 'ró'],
      correctIndex: 1,
      context: 'Không khí chuyển động ngoài tự nhiên',
      explanation: '"Gió" viết đúng chính tả bắt đầu bằng GI.'
    }
  ],
  TR_CH: [
    {
      id: 'sc7',
      pairType: 'TR_CH',
      sentence: 'Trăng khuyết lơ lửng trên bầu ___ đêm.',
      options: ['trời', 'chời'],
      correctIndex: 0,
      context: 'Bầu trời ban đêm',
      explanation: '"Trời" bắt đầu bằng TR.'
    },
    {
      id: 'sc8',
      pairType: 'TR_CH',
      sentence: 'Mẹ dẫn em đi sắm quần áo ở ___ Bến Thành.',
      options: ['trợ', 'chợ'],
      correctIndex: 1,
      context: 'Nơi mua bán giao thương',
      explanation: '"Chợ" bắt đầu bằng CH.'
    }
  ]
};

const MOCK_PAIRS_FALLBACK: Record<string, { word1: string; word2: string }[]> = {
  N_L: [
    { word1: 'nón', word2: 'lón' },
    { word1: 'nước', word2: 'lước' },
    { word1: 'nấm', word2: 'lấm' },
    { word1: 'nỗi', word2: 'lỗi' },
    { word1: 'nắng', word2: 'lắng' },
    { word1: 'nụ', word2: 'lụ' },
  ],
  S_X: [
    { word1: 'sáng', word2: 'xáng' },
    { word1: 'sắc', word2: 'xắc' },
    { word1: 'sơn', word2: 'xơn' },
    { word1: 'sung', word2: 'xung' },
    { word1: 'sấu', word2: 'xấu' },
    { word1: 'sót', word2: 'xót' },
  ],
  D_GI_R: [
    { word1: 'da', word2: 'gia' },
    { word1: 'dạy', word2: 'giạy' },
    { word1: 'dòng', word2: 'ròng' },
    { word1: 'dỗ', word2: 'giỗ' },
    { word1: 'dán', word2: 'rán' },
    { word1: 'dầu', word2: 'giầu' },
  ],
  TR_CH: [
    { word1: 'trăng', word2: 'chăng' },
    { word1: 'trời', word2: 'chời' },
    { word1: 'trẻ', word2: 'chẻ' },
    { word1: 'trung', word2: 'chung' },
    { word1: 'trà', word2: 'chà' },
    { word1: 'trắng', word2: 'chắng' },
  ],
};

const MOCK_WORDS_FALLBACK: Record<string, any[]> = {
  N_L: [
    { word: 'nắng', hint: 'Ánh mặt trời chiếu xuống', category: 'Thời tiết' },
    { word: 'lạnh', hint: 'Cảm giác khi mùa đông đến', category: 'Thời tiết' },
    { word: 'nước', hint: 'Chất lỏng uống hàng ngày', category: 'Tự nhiên' },
    { word: 'lửa', hint: 'Cháy sáng, tỏa nhiệt', category: 'Tự nhiên' },
  ],
  S_X: [
    { word: 'sáng', hint: 'Buổi đầu tiên trong ngày', category: 'Thời gian' },
    { word: 'xanh', hint: 'Màu của lá cây', category: 'Màu sắc' },
  ],
  D_GI_R: [
    { word: 'dừa', hint: 'Cây nhiệt đới có nước ngọt', category: 'Thực vật' },
    { word: 'gió', hint: 'Không khí chuyển động', category: 'Tự nhiên' },
  ],
  TR_CH: [
    { word: 'trăng', hint: 'Sáng trên bầu trời đêm', category: 'Tự nhiên' },
    { word: 'chim', hint: 'Loài có cánh, biết bay', category: 'Động vật' },
  ],
};

const MOCK_SCENARIOS_FALLBACK: Record<string, string[]> = {
  N_L: ['Bạn đang mua nước mắm ở chợ', 'Bạn hỏi đường đến nhà sách', 'Bạn gọi món ăn có nhiều từ N và L'],
  S_X: ['Bạn đang hỏi mua xe đạp', 'Bạn xin phép thầy giáo', 'Bạn mô tả buổi sáng của mình'],
  D_GI_R: ['Bạn giới thiệu gia đình', 'Bạn hỏi đường đến rừng', 'Bạn kể về giáo viên yêu thích'],
  TR_CH: ['Bạn kể về trường học', 'Bạn mua trái cây ở chợ', 'Bạn mô tả trẻ em chơi đùa'],
};

export const apiService = new APIService();

