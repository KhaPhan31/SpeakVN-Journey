import { GAME_CONFIG } from '@/utils/constants';
import { Audio } from 'expo-av';
import { apiService } from './api';

export const formatAudioUri = (url: string | null | undefined): string => {
  if (!url) return '';
  let uri = url;
  if (uri.startsWith('/')) {
    const apiBase = apiService.getBaseURL();
    const hostBase = apiBase.replace('/api/v1', '');
    uri = `${hostBase}${uri}`;
  }
  if (uri.includes('localhost') || uri.includes('127.0.0.1')) {
    const apiBase = apiService.getBaseURL();
    const hostMatch = apiBase.match(/https?:\/\/([^/]+)/);
    if (hostMatch && hostMatch[1]) {
      const serverHost = hostMatch[1];
      uri = uri.replace(/localhost:\d+/, serverHost)
               .replace(/127\.0\.0\.1:\d+/, serverHost)
               .replace('localhost', serverHost)
               .replace('127.0.0.1', serverHost);
    }
  }
  if (uri.startsWith('http://') && !uri.includes('192.168.') && !uri.includes('10.')) {
    uri = uri.replace('http://', 'https://');
  }
  return uri;
};

// ============================================
// AUDIO RECORDING SERVICE
// ============================================

export interface RecordingResult {
  uri: string;
  duration: number;
  file?: File | Blob;
}

class AudioService {
  private recording: Audio.Recording | null = null;
  private sound: Audio.Sound | null = null;

  // ============================================
  // RECORDING
  // ============================================

  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting audio permissions:', error);
      return false;
    }
  }

  async startRecording(): Promise<void> {
    try {
      // Request permissions
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Audio recording permission denied');
      }

      // Configure audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Create and start recording
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      this.recording = recording;
    } catch (error) {
      console.error('Error starting recording:', error);
      throw error;
    }
  }

  async stopRecording(): Promise<RecordingResult | null> {
    try {
      if (!this.recording) {
        return null;
      }

      const status = await this.recording.getStatusAsync();
      await this.recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      const uri = this.recording.getURI();
      const duration = status.durationMillis || 0;

      this.recording = null;

      if (!uri) {
        return null;
      }

      // Validate duration
      if (duration < GAME_CONFIG.MIN_RECORDING_DURATION) {
        throw new Error('Recording too short');
      }

      if (duration > GAME_CONFIG.MAX_RECORDING_DURATION) {
        throw new Error('Recording too long');
      }

      return {
        uri,
        duration: duration / 1000, // Convert to seconds
      };
    } catch (error) {
      console.error('Error stopping recording:', error);
      this.recording = null;
      throw error;
    }
  }

  async cancelRecording(): Promise<void> {
    try {
      if (this.recording) {
        await this.recording.stopAndUnloadAsync();
        this.recording = null;
      }
    } catch (error) {
      console.error('Error canceling recording:', error);
    }
  }

  getRecordingStatus(): Promise<Audio.RecordingStatus | null> {
    if (!this.recording) {
      return Promise.resolve(null);
    }
    return this.recording.getStatusAsync();
  }

  // ============================================
  // PLAYBACK
  // ============================================

  async playSound(uri: string): Promise<void> {
    try {
      // Stop any existing sound
      await this.stopSound();

      const targetUri = formatAudioUri(uri);

      const { sound } = await Audio.Sound.createAsync(
        { uri: targetUri },
        { shouldPlay: true }
      );

      this.sound = sound;

      // Clean up when finished
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          this.stopSound();
        }
      });
    } catch (error) {
      console.error('Error playing sound:', error);
      throw error;
    }
  }

  async stopSound(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.unloadAsync();
        this.sound = null;
      }
    } catch (error) {
      console.error('Error stopping sound:', error);
    }
  }

  async playClickSound(): Promise<void> {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        require('@/assets/audio/click.mp3'),
        { shouldPlay: true }
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.error('Error playing click sound:', error);
    }
  }

  // ============================================
  // UTILITIES
  // ============================================

  async convertToBlob(uri: string): Promise<Blob> {
    try {
      const response = await fetch(uri);
      return await response.blob();
    } catch (error) {
      console.error('Error converting to blob:', error);
      throw error;
    }
  }

  async convertToBase64(uri: string): Promise<string> {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          resolve(base64.split(',')[1]); // Remove data:audio/wav;base64, prefix
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error converting to base64:', error);
      throw error;
    }
  }

  cleanup(): void {
    this.cancelRecording();
    this.stopSound();
  }
}

export const audioService = new AudioService();

