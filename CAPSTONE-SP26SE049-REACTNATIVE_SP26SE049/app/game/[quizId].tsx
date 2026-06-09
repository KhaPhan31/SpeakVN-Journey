import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Image as RNImage,
  Dimensions,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Audio } from 'expo-av';

import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { formatAudioUri } from '@/services/audio';
import MouthViseme, { useWordAnimation } from '@/components/ui/MouthViseme';
import type { FaceType } from '@/components/ui/MouthViseme';
import { RecordingConsentModal } from '@/components/ui/RecordingConsentModal';
import { consentStore } from '@/store/useConsentStore';

const { width } = Dimensions.get('window');

// --- Types ---
type RenderMode =
  | 'MULTIPLE_CHOICE'
  | 'FIND_WRONG_WORD'
  | 'WRITING_FILL'
  | 'SPEAKING_READ'
  | 'GENERIC';

interface ParsedChallenge {
  id: string;
  mode: RenderMode;
  skillType: string;
  content: string;
  options: string[];
  correctAnswer: string;
  words: string[];
  errorIndex: number;
  correctWord: string;
  sentence: string;
  blankSentence: string;
  correctWords: string[];
  distractors: string[];
  transcript: string;
  correctSentence?: string;
  audioUrl: string | null;
  ipaText: string | null;
  imageUrl: string | null;
  hint: string | null;
  timeLimit: number | null;
  region?: string;
  listeningType?: 'basic' | 'advanced' | null;
}

interface QuizDetail {
  id: string;
  name: string;
  passingScore: number;
  timeLimitSeconds: number;
  challenges: ParsedChallenge[];
  dialect?: string;
  rewardCatalogId?: string;
  rewardName?: string;
  rewardIconUrl?: string;
}

// --- Normalizer ---
function parseChallenge(raw: any): ParsedChallenge {
  const ch = raw?.challenge ?? raw ?? {};
  const meta: any = typeof ch.metadataJson === 'string' ? JSON.parse(ch.metadataJson) : (ch.metadataJson ?? {});
  const skillType = (ch.skillType ?? meta.skill_type ?? 'READING').toUpperCase();

  let mode: RenderMode = 'GENERIC';
  const hasOptions = Array.isArray(meta.options) && meta.options.length > 0;
  const hasWords = Array.isArray(meta.words) && meta.words.length > 0;
  const hasWriting = meta.blankSentence || meta.sentence || meta.correctAnswer || Array.isArray(meta.correctWords);
  const hasTranscript = typeof meta.transcript === 'string' || typeof meta.text === 'string';

  if (hasWords && meta.error_index !== undefined) {
    mode = 'FIND_WRONG_WORD';
  } else if (hasOptions) {
    mode = 'MULTIPLE_CHOICE';
  } else if (skillType === 'WRITING' || hasWriting) {
    mode = 'WRITING_FILL';
  } else if (skillType === 'SPEAKING' || hasTranscript) {
    mode = 'SPEAKING_READ';
  }

  let cWords: string[] = [];
  if (meta.correctAnswer) cWords = [meta.correctAnswer];
  else if (Array.isArray(meta.correctWords)) cWords = meta.correctWords;

  let dtrs: string[] = [];
  if (Array.isArray(meta.alternatives)) dtrs = meta.alternatives;
  else if (Array.isArray(meta.distractors)) dtrs = meta.distractors;

  return {
    id: ch.id ?? '',
    mode,
    skillType,
    content: ch.contentText ?? meta.content_text ?? '',
    options: hasOptions ? meta.options : [],
    correctAnswer: meta.correctAnswer ?? meta.correct_answer ?? '',
    words: hasWords ? meta.words : [],
    errorIndex: typeof meta.error_index === 'number' ? meta.error_index : -1,
    correctWord: meta.correct_word ?? '',
    sentence: meta.sentence ?? meta.fullSentence ?? '',
    blankSentence: meta.blankSentence ?? '',
    correctWords: cWords,
    distractors: dtrs,
    transcript: meta.transcript ?? meta.text ?? '',
    correctSentence: meta.correctSentence ?? meta.fullCorrectText ?? '',
    audioUrl: meta.audioUrl ?? meta.audio_url ?? meta.referenceAudioUrl ?? meta.reference_audio_url ?? null,
    ipaText: meta.ipaText ?? meta.ipa_text ?? meta.phoneticTranscriptionIpa ?? meta.phonetic_transcription_ipa ?? null,
    imageUrl: meta.imageUrl ?? null,
    hint: meta.hint || null,
    timeLimit: meta.timeLimit ?? meta.time_limit ?? meta.timeLimitSeconds ?? null,
    region: ch.region ?? meta.region ?? null,
    listeningType: meta.listeningType ?? meta.listening_type ?? null,
  };
}

const SKILL_META: Record<string, any> = {
  LISTENING: { icon: 'headset-outline', color: '#6366f1', label: 'Luyện nghe' },
  SPEAKING: { icon: 'mic-outline', color: '#f59e0b', label: 'Luyện nói' },
  WRITING: { icon: 'create-outline', color: '#10b981', label: 'Luyện viết' },
  READING: { icon: 'book-outline', color: '#ec4899', label: 'Luyện đọc' },
};

export default function QuizScreen() {
  const { quizId, customPathId } = useLocalSearchParams<{ quizId: string, customPathId?: string }>();
  const router = useRouter();
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [wordPicked, setWordPicked] = useState<number | null>(null);
  const [writingInput, setWritingInput] = useState<string>('');
  const [answered, setAnswered] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);

  // Audio & Voice States
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [noiseCancellation, setNoiseCancellation] = useState(true);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [showFullSuggestion, setShowFullSuggestion] = useState(false);
  const [listenCount, setListenCount] = useState<number>(0);
  const [audioPlays, setAudioPlays] = useState<Record<number, number>>({});

  const [speakingResult, setSpeakingResult] = useState<{
    score: number;
    isCorrect: boolean;
    transcription: string;
    wordDetails: any[];
    feedback: string;
  } | null>(null);

  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // --- Pronunciation Model Popup State ---
  const [showPronModel, setShowPronModel] = useState(false);
  const [pronWord, setPronWord] = useState('');
  const [pronFaceType, setPronFaceType] = useState<FaceType>('child');
  const [selectedVoice, setSelectedVoice] = useState<string>('banmai');
  const [playingPronTTS, setPlayingPronTTS] = useState(false);
  const { currentViseme, isPlaying: pronIsPlaying, playWord: pronPlayWord, stop: pronStop } = useWordAnimation();

  // --- Consent Dialog State ---
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingRecordAfterConsent, setPendingRecordAfterConsent] = useState(false);

  // --- Feedback Popup State ---
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  const openPronModel = useCallback((word: string) => {
    setPronWord(word);
    setSelectedVoice('banmai');
    setShowPronModel(true);
  }, []);

  const closePronModel = useCallback(() => {
    setShowPronModel(false);
    pronStop();
    setPlayingPronTTS(false);
  }, [pronStop]);

  const handlePronModelPlay = async () => {
    if (pronIsPlaying || playingPronTTS) {
      pronStop();
      setPlayingPronTTS(false);
      return;
    }
    setPlayingPronTTS(true);
    try {
      const res = await apiService.getTTS(pronWord, selectedVoice);
      if (res.success && res.data?.async) {
        const uri = formatAudioUri(res.data.async);
        if (sound) await sound.unloadAsync();
        const { sound: newSound } = await Audio.Sound.createAsync({ uri });
        setSound(newSound);
        pronPlayWord(pronWord, 320);
        await newSound.playAsync();
      } else {
        pronPlayWord(pronWord, 320);
      }
    } catch {
      pronPlayWord(pronWord, 320);
    } finally {
      setPlayingPronTTS(false);
    }
  };

  useEffect(() => {
    fetchQuiz();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [quizId]);

  // --- Consent Prompt Logic ---
  useEffect(() => {
    if (finished || loading || !quiz) return;
    const currentCh = quiz.challenges[idx];
    if (currentCh?.mode === 'SPEAKING_READ' && consentStore.needsPrompt && !showConsentModal) {
      setShowConsentModal(true);
    }
  }, [idx, quiz, loading, finished, showConsentModal]);

  // --- Timer Logic ---
  useEffect(() => {
    if (finished || loading || !quiz) return;
    const currentCh = quiz.challenges[idx];

    // Allow timer for speaking questions if requested
    // if (currentCh?.mode === 'SPEAKING_READ') {
    //   setTimeLeft(null);
    //   return;
    // }

    const total = quiz.challenges.length;
    const perQLimit = currentCh?.timeLimit ?? (total > 0 && quiz.timeLimitSeconds > 0 ? Math.round(quiz.timeLimitSeconds / total) : 0);

    if (perQLimit > 0 && timeLeft === null && !answered) {
      setTimeLeft(perQLimit);
    }

    if (timeLeft !== null && timeLeft > 0 && !answered) {
      const timer = setInterval(() => {
        setTimeLeft(t => {
          if (t === null) return null;
          if (t <= 1) {
            clearInterval(timer);
            // Time out: mark as answered and wrong
            setAnswered(true);
            setIsCurrentCorrect(false);
            explainAnswer(currentCh, 'Người dùng chưa chọn đáp án (Hết thời gian)');
            return 0;
          }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [idx, timeLeft, answered, finished, loading, quiz]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const [qRes, cRes] = await Promise.all([
        apiService.getQuiz(quizId),
        apiService.getChallenges(quizId)
      ]);

      if (qRes.success && cRes.success) {
        const challenges = (cRes.data as any[]).map(parseChallenge);
        const shuffledChallenges = [...challenges].sort(() => Math.random() - 0.5);
        setQuiz({
          id: qRes.data.id,
          name: qRes.data.name || qRes.data.title || 'Bài học',
          passingScore: qRes.data.passingScore || 70,
          timeLimitSeconds: qRes.data.timeLimitSeconds || 0,
          challenges: shuffledChallenges,
          dialect: qRes.data.dialect,
          rewardCatalogId: qRes.data.rewardCatalogId,
          rewardName: qRes.data.rewardName,
          rewardIconUrl: qRes.data.rewardIconUrl,
        });
      }
    } catch (error) {
      console.error('Error fetching quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  /** Immediately start the native audio recording */
  const doStartRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
    } catch {
      Alert.alert('Lỗi', 'Không thể truy cập microphone.');
    }
  };

  /**
   * Entry point for the mic button.
   * Shows the consent dialog if needed, otherwise starts immediately.
   */
  const startRecording = async () => {
    if (consentStore.needsPrompt) {
      // Show consent modal; actual recording starts in handleConsentDecide
      setPendingRecordAfterConsent(true);
      setShowConsentModal(true);
    } else {
      await doStartRecording();
    }
  };

  const handleConsentDecide = async (granted: boolean, remember: boolean) => {
    consentStore.setConsent(granted, remember);
    setShowConsentModal(false);
    if (pendingRecordAfterConsent) {
      setPendingRecordAfterConsent(false);
      await doStartRecording();
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (uri) {
        await submitSpeaking(uri);
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể lưu ghi âm.');
    }
  };

  const submitSpeaking = async (uriOverride?: string) => {
    const uriToUse = uriOverride || recordedUri;
    if (!uriToUse) return;
    setIsAnalyzing(true);
    const currentCh = quiz?.challenges[idx];
    if (!currentCh) return;
    
    const consentGiven = consentStore.consent === 'GRANTED';

    try {
      const targetTxt = currentCh.transcript || currentCh.content || '';
      const res = await apiService.analyzePronunciation(
        uriToUse,
        targetTxt,
        quiz?.dialect || currentCh.region,
        consentGiven,
      );
      
      if (res.success && res.data) {
        const d = res.data;
        const accuracy = d.azureAccuracy || d.score || d.accuracy || 0;
        const isCorrect = d.isCorrect ?? (accuracy >= 80);
        const transcribedText = d.azureTranscript || d.transcription || '';
        const wordDetails = d.word_details || d.wordDetails || [];
        const audioUrl = d.audioUrl || '';
        const asrLatency = d.azureLatencyMs || 0;

        // Save speaking attempt and get final refined feedback from Groq
        const feedbackRes = await apiService.getSpeakingFeedback({
          transcribedText,
          targetText: targetTxt,
          challengeId: currentCh.id || null,
          dialect: quiz?.dialect || currentCh.region || '',
          audioUrl: audioUrl,
          consentGiven: consentGiven,
          asrProcessingTimeMs: asrLatency,
          asrScore: accuracy,
          wordDetails: wordDetails,
          recordId: d.recordId || d.record_id || null
        });

        // Use backend feedback endpoint response or fallback to evaluate response
        const finalData = (feedbackRes.success && feedbackRes.data) ? feedbackRes.data : d;
        const finalAccuracy = finalData.score ?? finalData.accuracy ?? accuracy;
        const finalIsCorrect = finalData.isCorrect ?? (finalAccuracy >= 80);
        const feedbackText = finalData.feedback || finalData.suggestion || finalData.errorDetail || finalData.reply || d.feedback || '';

        setAnswered(true);
        setIsCurrentCorrect(finalIsCorrect);
        if (finalIsCorrect) setScore(s => s + 1);
        
        setExplanation(feedbackText || (finalIsCorrect ? 'Phát âm rất tốt!' : 'Cần cải thiện thêm.'));

        setSpeakingResult({
          score: finalAccuracy,
          isCorrect: finalIsCorrect,
          transcription: finalData.transcribedText || finalData.azureTranscript || transcribedText,
          wordDetails: finalData.wordDetails || finalData.word_details || wordDetails,
          feedback: feedbackText
        });
        setShowFeedbackModal(true);
      } else {
        throw new Error(res.error || 'Phân tích thất bại');
      }
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể phân tích.');
    } finally {
      setIsAnalyzing(false);
      setRecordedUri(null);
    }
  };

  const handleSelect = (opt: string) => {
    if (answered) return;
    const currentCh = quiz?.challenges[idx];
    if (!currentCh) return;
    if (currentCh.skillType === 'LISTENING' && (currentCh.audioUrl || currentCh.transcript) && (audioPlays[idx] || 0) === 0) {
      Alert.alert('Thông báo', 'Bạn cần nghe âm thanh trước khi chọn đáp án!');
      return;
    }
    setSelected(opt);
    const isCorrect = opt === currentCh.correctAnswer;
    setAnswered(true);
    setIsCurrentCorrect(isCorrect);
    if (isCorrect) {
      setScore(s => s + 1);
    }
    explainAnswer(currentCh, opt);
  };

  const handleWordClick = (wordIdx: number) => {
    if (answered) return;
    const currentCh = quiz?.challenges[idx];
    if (!currentCh) return;
    if (currentCh.skillType === 'LISTENING' && (currentCh.audioUrl || currentCh.transcript) && (audioPlays[idx] || 0) === 0) {
      Alert.alert('Thông báo', 'Bạn cần nghe âm thanh trước khi chọn đáp án!');
      return;
    }
    setWordPicked(wordIdx);
    const isCorrect = wordIdx === currentCh.errorIndex;
    setAnswered(true);
    setIsCurrentCorrect(isCorrect);
    if (isCorrect) {
      setScore(s => s + 1);
    }
    explainAnswer(currentCh, currentCh.words[wordIdx] || '');
  };

  const handleWritingSubmit = () => {
    if (answered || !writingInput.trim()) return;
    const currentCh = quiz?.challenges[idx];
    if (!currentCh) return;
    if (currentCh.skillType === 'LISTENING' && (currentCh.audioUrl || currentCh.transcript) && (audioPlays[idx] || 0) === 0) {
      Alert.alert('Thông báo', 'Bạn cần nghe âm thanh trước khi trả lời!');
      return;
    }
    
    const isCorrect = currentCh.correctWords.some(w => 
      w.toLowerCase().replace(/[.,!?;:]/g, '') === writingInput.trim().toLowerCase().replace(/[.,!?;:]/g, '')
    );
    
    setAnswered(true);
    setIsCurrentCorrect(isCorrect);
    if (isCorrect) {
      setScore(s => s + 1);
    }
    explainAnswer(currentCh, writingInput.trim());
  };

  const explainAnswer = async (ch: ParsedChallenge, sel: string) => {
    setExplaining(true);
    try {
      const res = await apiService.explainQuizAnswer({
        question: ch.content,
        selectedAnswer: sel,
        correctAnswer: ch.correctAnswer || ch.correctWord || ch.correctWords?.[0] || 'Unknown',
        skillType: ch.skillType || 'READING',
        transcript: ch.transcript || '',
        correctSentence: ch.correctSentence || ''
      });
      if (res.success) {
        setExplanation(res.data.explanation || res.data.reply);
        setShowFeedbackModal(true);
      }
    } catch (err) {
      console.error('Explain error:', err);
    } finally {
      setExplaining(false);
    }
  };

  const playTTS = async (text: string) => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });

      // Map dialect to FPT voice code
      let voiceCode = 'banmai';
      const d = (quiz?.dialect || 'northern').toLowerCase();
      if (d === 'central' || d === 'trung') {
        voiceCode = 'myan';
      } else if (d === 'southern' || d === 'south' || d === 'nam') {
        voiceCode = 'linhsan';
      } else if (d === 'northern' || d === 'north' || d === 'bac') {
        voiceCode = 'banmai';
      } else {
        voiceCode = d;
      }

      const res = await apiService.getTTS(text, voiceCode);
      if (res.success && res.data.async) {
        const uri = formatAudioUri(res.data.async);
        const { sound: newSound } = await Audio.Sound.createAsync({ uri });
        setSound(newSound);
        await newSound.playAsync();
      }
    } catch (error) {
      console.error('TTS error:', error);
    }
  };

  const playRegionalTTS = async (text: string, voice: string) => {
    setPlayingVoice(voice);
    try {
      if (sound) {
        await sound.unloadAsync();
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });
      const res = await apiService.getTTS(text, voice);
      if (res.success && res.data.async) {
        const uri = formatAudioUri(res.data.async);
        const { sound: newSound } = await Audio.Sound.createAsync({ uri });
        setSound(newSound);
        await newSound.playAsync();
      }
    } catch (error) {
      console.error('Regional TTS error:', error);
    } finally {
      setPlayingVoice(null);
    }
  };

  const playListeningAudio = async (ch: ParsedChallenge) => {
    try {
      const plays = audioPlays[idx] || 0;
      if (plays >= 2) return;

      setPlayingVoice(ch.audioUrl ? 'url' : 'tts');
      if (ch.audioUrl) {
        await playAudioUrl(ch.audioUrl);
      } else {
        let voiceCode = 'banmai';
        const r = (ch.region || quiz?.dialect || 'NORTH').toUpperCase();
        if (r === 'CENTRAL' || r === 'TRUNG') {
          voiceCode = 'myan';
        } else if (r === 'SOUTH' || r === 'NAM') {
          voiceCode = 'linhsan';
        } else {
          voiceCode = 'banmai';
        }
        await playRegionalTTS(ch.transcript || ch.content, voiceCode);
      }
      setAudioPlays(prev => ({ ...prev, [idx]: plays + 1 }));
    } catch (error) {
      console.error('playListeningAudio error:', error);
    } finally {
      setPlayingVoice(null);
    }
  };

  const playAudioUrl = async (url: string) => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });
      const uri = formatAudioUri(url);
      const { sound: newSound } = await Audio.Sound.createAsync({ uri });
      setSound(newSound);
      await newSound.playAsync();
    } catch (error) {
      console.error('Play audio error:', error);
    }
  };

  const goNext = () => {
    setTimeLeft(null);
    if (idx + 1 >= (quiz?.challenges?.length || 0)) {
      handleFinish();
    } else {
      setIdx(idx + 1);
      setSelected(null);
      setWordPicked(null);
      setWritingInput('');
      setAnswered(false);
      setIsCurrentCorrect(null);
      setExplanation(null);
      setSpeakingResult(null);
      setRecordedUri(null);
      setIsRecording(false);
      setShowFullSuggestion(false);
      setListenCount(0);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    const total = quiz?.challenges.length || 1;
    const pct = Math.round((score / total) * 100);
    try {
      let res;
      if (customPathId) {
        res = await apiService.submitCustomPathProgress(quizId, pct);
      } else {
        res = await apiService.completeQuiz(quizId, {
          score: pct,
          correctAnswers: score,
          totalQuestions: total,
          timeTakenSeconds: 0
        });
      }
      if (res.success) {
        setResult(res.data);
        setFinished(true);
      }
    } catch (error) {
      console.error('Complete error:', error);
      setFinished(true);
    } finally {
      setSaving(false);
    }
  };

  const handleExit = () => {
    if (finished) {
      router.back();
    } else {
      Alert.alert(
        'Thoát bài học?',
        'Tiến trình của bạn sẽ không được lưu.',
        [
          { text: 'Ở lại', style: 'cancel' },
          { text: 'Thoát', style: 'destructive', onPress: () => router.back() }
        ]
      );
    }
  };

  if (loading) return <DoodleLoading message="Đang chuẩn bị thử thách..." />;
  if (!quiz) return <View style={styles.center}><Text>Không tìm thấy bài học</Text></View>;

  if (finished) {
    const isPassed = (result?.score ?? Math.round((score / (quiz.challenges.length || 1)) * 100)) >= quiz.passingScore;
    const stars = result?.starsEarned ?? (isPassed ? 3 : 0);

    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} showsVerticalScrollIndicator={false}>
            <Animated.View entering={FadeInDown.duration(600).springify()} style={{ alignItems: 'center', width: '100%' }}>
              <View style={{ marginBottom: 16 }}>
                <DoodleIcon 
                  name={stars > 0 ? 'trophy' : 'bulb'} 
                  size={80} 
                  color={stars > 0 ? '#F59E0B' : '#6366F1'} 
                />
              </View>
              <Text style={styles.resultTitle}>
                {stars > 0 ? 'Xuất sắc!' : 'Cố lên nhé!'}
              </Text>
              <Text style={styles.resultSub}>
                {stars > 0 ? 'Bạn đã hoàn thành bài học thành công!' : 'Hãy thử lại để đạt kết quả tốt hơn nhé'}
              </Text>

              {/* Stars Grid */}
              <View style={styles.starsGrid}>
                {[1, 2, 3].map((s, i) => (
                  <Animated.View 
                    key={s} 
                    entering={FadeInDown.delay(i * 150 + 200).springify()}
                    style={[
                      styles.starWrapper, 
                      s <= stars ? styles.starEarned : styles.starEmpty,
                      s === 2 && { transform: [{ translateY: -15 }] }
                    ]}
                  >
                    <DoodleIcon name="star" size={40} color={s <= stars ? '#F59E0B' : '#D1D5DB'} />
                  </Animated.View>
                ))}
              </View>

              {/* Stats Box */}
              <View style={[styles.statsRow, { justifyContent: 'center' }]}>
                <View style={[styles.statBox, { backgroundColor: '#E8F5E9', borderColor: '#10B981', shadowColor: '#10B981', maxWidth: 220 }]}>
                  <Text style={[styles.statValue, { color: '#059669' }]}>{score}/{quiz.challenges.length}</Text>
                  <Text style={[styles.statLabel, { color: '#10B981' }]}>CHÍNH XÁC</Text>
                </View>
              </View>

              {/* Achievement Area */}
              {((result?.earnedReward || result?.rewardAlreadyEarned) || (stars > 0 && quiz?.rewardCatalogId)) && (
                <Animated.View 
                  entering={FadeInDown.delay(500).springify()}
                  style={styles.achievementBox}
                >
                  <View style={styles.achievementIconWrapper}>
                    {result?.earnedReward?.iconUrl || quiz?.rewardIconUrl ? (
                      <RNImage 
                        source={{ uri: result?.earnedReward?.iconUrl || quiz?.rewardIconUrl }} 
                        style={{ width: 32, height: 32 }} 
                        resizeMode="contain" 
                      />
                    ) : (
                      <DoodleIcon name="trophy" size={28} color="#F59E0B" />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.achievementTag}>
                      {result?.rewardAlreadyEarned || (!result?.earnedReward && quiz?.rewardCatalogId) ? 'ĐÃ NHẬN THÀNH TỰU' : '✨ THÀNH TỰU MỚI! ✨'}
                    </Text>
                    <Text style={styles.achievementName} numberOfLines={1}>
                      {result?.earnedReward?.name || quiz?.rewardName || 'Huy chương xuất sắc'}
                    </Text>
                  </View>
                </Animated.View>
              )}
            </Animated.View>
            
            <View style={styles.resultFooter}>
              <Pressable style={styles.accentButton} onPress={() => router.replace('/roadmap' as any)}>
                <Text style={styles.accentButtonText}>TIẾP TỤC</Text>
                <DoodleIcon name="arrow-forward" size={20} color="white" />
              </Pressable>
              
              <View style={styles.resultActions}>
                <Pressable style={[styles.secondaryActionBtn, { flex: 1 }]} onPress={handleExit}>
                  <Text style={styles.secondaryActionText}>Thoát</Text>
                </Pressable>
                <Pressable style={[styles.secondaryActionBtn, { flex: 1, backgroundColor: '#FEF08A' }]} onPress={() => {
                  setIdx(0); setScore(0); setSelected(null); setAnswered(false);
                  setFinished(false); setWritingInput(''); setWordPicked(null);
                  setResult(null); setSpeakingResult(null); setTimeLeft(null);
                  setAudioPlays({});
                  if (quiz) {
                    setQuiz({
                      ...quiz,
                      challenges: [...quiz.challenges].sort(() => Math.random() - 0.5),
                    });
                  }
                }}>
                  <Text style={styles.secondaryActionText}>Chơi lại</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  const currentCh = quiz.challenges[idx];
  const skill = SKILL_META[currentCh.skillType] || SKILL_META.READING;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Progress Header */}
        <View style={styles.header}>
          <Pressable onPress={handleExit} style={styles.closeButton}>
            <DoodleIcon name="arrow-back" size={24} color="#1f2937" />
          </Pressable>
          
          <View style={styles.headerNumberBadge}>
            <Text style={styles.headerNumberText}>{idx + 1}</Text>
          </View>

          <View style={styles.progressBarBg}>
            <Animated.View 
              style={[
                styles.progressBarFill, 
                { width: `${((idx) / quiz.challenges.length) * 100}%` }
              ]} 
            />
          </View>
        </View>

        {timeLeft !== null && !answered && (
          <View style={[
            styles.floatingTimer,
            timeLeft < 10 ? styles.timerDanger : styles.timerNormal
          ]}>
            <DoodleIcon name="time" size={20} color="white" />
            <Text style={styles.floatingTimerText}>{timeLeft}</Text>
          </View>
        )}

        <ScrollView 
          style={styles.mainContent} 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          bounces={true}
          scrollEnabled={true}
        >
          <Animated.View key={idx} entering={FadeInDown.duration(400)} style={styles.challengeContainer}>
            <View style={styles.topInfo}>
              {/* Skill Badge */}
              <View style={[styles.skillBadge, { backgroundColor: skill.color + '20' }]}>
                <DoodleIcon name={skill.icon} size={14} color={skill.color} />
                <Text style={[styles.skillBadgeText, { color: skill.color }]}>{skill.label}</Text>
              </View>
            </View>

            {/* Question Card with "CÂU HỎI" tag */}
            <View style={styles.questionCard}>
              <View style={styles.questionBadge}>
                <Text style={styles.questionBadgeText}>CÂU HỎI</Text>
              </View>
              {currentCh.skillType === 'LISTENING' ? (
                <View style={{ width: '100%', alignItems: 'center', marginTop: 10 }}>
                  <Text style={styles.questionInstructionText}>
                    {(() => {
                      if (currentCh.mode === 'WRITING_FILL') {
                        return 'Nghe và viết lại:';
                      }
                      return currentCh.listeningType === 'advanced'
                        ? 'Nghe và chọn từ viết đúng của từ bị đọc sai:'
                        : 'Nghe và chọn đáp án đúng:';
                    })()}
                  </Text>
                  <Text style={styles.questionText}>
                    {(() => {
                      if (answered) {
                        if (currentCh.listeningType === 'advanced') {
                          return `Mẫu câu: ${currentCh.content}`;
                        } else {
                          const correctAns = currentCh.correctAnswer || currentCh.correctWord || currentCh.correctWords?.[0] || '';
                          return `Đáp án đúng: ${correctAns}`;
                        }
                      } else {
                        if (currentCh.listeningType === 'advanced') {
                          return '......';
                        } else {
                          return 'Đáp án đúng: ......';
                        }
                      }
                    })()}
                  </Text>
                  
                  {/* Listening Play Button and Status */}
                  <View style={{ alignItems: 'center', marginTop: 16, gap: 6 }}>
                    <Pressable
                      disabled={answered || (audioPlays[idx] || 0) >= 2 || playingVoice !== null}
                      onPress={() => playListeningAudio(currentCh)}
                      style={[
                        styles.listeningPlayBtn,
                        (answered || (audioPlays[idx] || 0) >= 2 || playingVoice !== null) && { opacity: 0.4 }
                      ]}
                    >
                      <DoodleIcon name="volume-high" size={28} color="#1f2937" />
                      {/* Counter bubble */}
                      <View style={styles.listeningCounterBubble}>
                        <Text style={styles.listeningCounterText}>
                          {2 - (audioPlays[idx] || 0)}
                        </Text>
                      </View>
                    </Pressable>
                    <Text style={styles.listeningStatusText}>
                      {playingVoice !== null ? "Đang phát..." : `Nghe âm thanh (${2 - (audioPlays[idx] || 0)}/2)`}
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.questionText}>
                    {currentCh.mode === 'SPEAKING_READ' ? 'Phát âm từ hoặc câu dưới đây' : currentCh.content}
                  </Text>
                  
                  {/* Audio Play button inside card (non-speaking) */}
                  {currentCh.mode !== 'SPEAKING_READ' && (currentCh.audioUrl || currentCh.transcript || currentCh.sentence || currentCh.content) && (
                    <Pressable 
                      onPress={() => {
                        if (currentCh.audioUrl) {
                          playAudioUrl(currentCh.audioUrl);
                        } else if (currentCh.transcript) {
                          playTTS(currentCh.transcript);
                        } else if (currentCh.sentence) {
                          playTTS(currentCh.sentence);
                        } else {
                          playTTS(currentCh.content);
                        }
                      }} 
                      style={styles.playButton}
                    >
                      <DoodleIcon name="volume-high" size={24} color="#1f2937" />
                    </Pressable>
                  )}
                </>
              )}

              {/* "Xem mô hình phát âm", "Feedback AI" & optional "Thử lại" buttons */}
              {answered && (
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <Pressable
                    style={styles.pronModelCardBtn}
                    onPress={() => openPronModel(
                      currentCh.transcript || currentCh.correctSentence || currentCh.sentence || currentCh.content
                    )}
                  >
                    <DoodleIcon name="person-circle-outline" size={15} color="#49B6E5" />
                    <Text style={styles.pronModelCardBtnText}>Mô hình phát âm</Text>
                  </Pressable>
                  
                  <Pressable
                    style={styles.feedbackCardBtn}
                    onPress={() => setShowFeedbackModal(true)}
                  >
                    <DoodleIcon name="chatbubble-ellipses-outline" size={15} color="#10B981" />
                    <Text style={styles.feedbackCardBtnText}>AI phản hồi</Text>
                  </Pressable>

                  {currentCh.mode === 'SPEAKING_READ' && speakingResult && !speakingResult.isCorrect && (
                    <Pressable 
                      style={styles.retryCardBtn}
                      onPress={() => {
                        setAnswered(false);
                        setSpeakingResult(null);
                        setIsCurrentCorrect(null);
                        setRecordedUri(null);
                        setShowFullSuggestion(false);
                        setListenCount(0);
                      }}
                    >
                      <DoodleIcon name="refresh" size={15} color="#4B5563" />
                      <Text style={styles.retryCardBtnText}>Thử lại</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>

            {currentCh.imageUrl && (
              <View style={styles.questionImageCard}>
                <RNImage 
                  source={{ uri: currentCh.imageUrl }} 
                  style={styles.questionImage} 
                  resizeMode="cover"
                />
              </View>
            )}

            {/* Interaction Area */}
            <View style={styles.optionsArea}>
              
              {/* 1. MULTIPLE CHOICE */}
              {currentCh.mode === 'MULTIPLE_CHOICE' && (
                <View style={styles.optionsGrid}>
                  {currentCh.options.map((opt, i) => {
                    const isSelected = selected === opt && !answered;
                    const isCorrect = answered && opt === currentCh.correctAnswer;
                    const isWrong = answered && selected === opt && opt !== currentCh.correctAnswer;

                    return (
                      <Pressable
                        key={i}
                        onPress={() => handleSelect(opt)}
                        disabled={answered}
                        style={[
                          styles.optionCard,
                          isSelected && styles.optionSelected,
                          isCorrect && styles.optionCorrect,
                          isWrong && styles.optionWrong,
                          (!answered && !isSelected) && styles.optionDefault,
                        ]}
                      >
                        <View style={[
                          styles.optionIndex,
                          isSelected && styles.optionIndexSelected,
                          isCorrect && styles.optionIndexCorrect,
                          isWrong && styles.optionIndexWrong,
                        ]}>
                          {isCorrect ? (
                            <DoodleIcon name="checkmark-circle" size={20} color="white" />
                          ) : isWrong ? (
                            <DoodleIcon name="close-circle" size={20} color="white" />
                          ) : (
                            <Text style={styles.optionIndexText}>{String.fromCharCode(65 + i)}</Text>
                          )}
                        </View>
                        <Text style={[
                          styles.optionText,
                          isCorrect && { color: '#059669', fontFamily: 'Nunito-Black' },
                          isWrong && { color: '#E11D48', fontFamily: 'Nunito-Black' }
                        ]}>{opt}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* 2. FIND WRONG WORD */}
              {currentCh.mode === 'FIND_WRONG_WORD' && (
                <View style={styles.wrongWordContainer}>
                  <Text style={styles.wrongWordHint}>
                    <DoodleIcon name="hand-right-outline" size={16} /> Chạm vào từ viết SAI:
                  </Text>
                  <View style={styles.wrongWordGrid}>
                    {currentCh.words.map((w, i) => {
                      const isError = answered && i === currentCh.errorIndex;
                      const isPickedWrong = answered && i === wordPicked && i !== currentCh.errorIndex;
                      const isPicked = wordPicked === i && !answered;

                      return (
                        <Pressable
                          key={i}
                          onPress={() => handleWordClick(i)}
                          disabled={answered}
                          style={[
                            styles.wordCard,
                            isError ? styles.wordCorrect : null,
                            isPickedWrong ? styles.wordWrong : null,
                            isPicked ? styles.wordSelected : null,
                            (!answered && !isPicked) ? styles.wordDefault : null,
                          ]}
                        >
                          <Text style={[
                            styles.wordText,
                            isError && { color: '#059669', textDecorationLine: 'line-through' },
                            isPickedWrong && { color: '#E11D48' }
                          ]}>{w}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* 3. WRITING FILL */}
              {currentCh.mode === 'WRITING_FILL' && (
                <View style={styles.writingContainer}>
                  {(currentCh.blankSentence || currentCh.sentence) && (
                    <View style={styles.sentenceCard}>
                      <Text style={styles.sentenceText}>
                        &quot;
                        {currentCh.blankSentence ? currentCh.blankSentence.split('_').map((part, i, arr) => (
                          <React.Fragment key={i}>
                            {part}
                            {i < arr.length - 1 && (
                              <Text style={[
                                styles.blankSpace,
                                answered && isCurrentCorrect ? styles.blankCorrect : null,
                                answered && isCurrentCorrect === false ? styles.blankWrong : null,
                                !answered ? styles.blankDefault : null
                              ]}>
                                {answered ? (isCurrentCorrect ? writingInput : `${writingInput} (Đúng: ${currentCh.correctWords.join('/')})`) : (writingInput || '...')}
                              </Text>
                            )}
                          </React.Fragment>
                        )) : currentCh.sentence}
                        &quot;
                      </Text>
                    </View>
                  )}
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={[styles.writingInput, answered && { backgroundColor: '#F3F4F6' }]}
                      placeholder="Viết đáp án của bạn vào đây..."
                      value={writingInput}
                      onChangeText={setWritingInput}
                      editable={!answered}
                      onSubmitEditing={handleWritingSubmit}
                    />
                    {!answered && (
                      <DoodleIcon name="create" size={24} color="#49B6E5" style={styles.inputIcon} />
                    )}
                  </View>
                  {!answered && (
                    <Pressable 
                      style={[styles.submitButton, !writingInput.trim() && { opacity: 0.5 }]} 
                      onPress={handleWritingSubmit}
                      disabled={!writingInput.trim()}
                    >
                      <Text style={styles.submitButtonText}>KIỂM TRA</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {/* 4. SPEAKING MODE */}
              {currentCh.mode === 'SPEAKING_READ' && (
                <View style={styles.speakingContainer}>
                  
                  {/* Premium Speaking Target Card */}
                  <View style={styles.speakingTargetCard}>
                    {(() => {
                      const targetText = currentCh.transcript || currentCh.content || '';
                      const isShortText = targetText.length < 15;
                      return (
                        <Text style={[
                          styles.speakingTextText,
                          isShortText ? { fontSize: 36, lineHeight: 44 } : { fontSize: 22, lineHeight: 30 }
                        ]}>
                          &quot;{targetText}&quot;
                        </Text>
                      );
                    })()}
                    
                    <View style={styles.speakingMetaRow}>
                      {currentCh.ipaText && (
                        <View style={styles.ipaWrapper}>
                          <Text style={styles.ipaTextText}>/{currentCh.ipaText}/</Text>
                        </View>
                      )}
                      {(currentCh.audioUrl || currentCh.transcript) && (
                        <View style={styles.speakingListenBadge}>
                          <Pressable 
                            style={[
                              styles.speakingVolumeBtn,
                              listenCount >= 2 && { opacity: 0.4 }
                            ]}
                            disabled={listenCount >= 2}
                            onPress={() => {
                              if (listenCount >= 2) return;
                              setListenCount(prev => prev + 1);
                              if (currentCh.audioUrl) {
                                playAudioUrl(currentCh.audioUrl);
                              } else {
                                playTTS(currentCh.transcript || currentCh.content);
                              }
                            }}
                          >
                            <DoodleIcon name="volume-high" size={20} color="#1f2937" />
                          </Pressable>
                          <Text style={styles.speakingListenBadgeText}>
                            Còn {2 - listenCount} lần nghe
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Noise cancellation Switch */}
                  {!answered && !isAnalyzing && (
                    <Pressable 
                      style={styles.noiseCancellationBtn}
                      onPress={() => setNoiseCancellation(prev => !prev)}
                    >
                      <DoodleIcon 
                        name={noiseCancellation ? "mic-off-circle" : "mic-circle"} 
                        size={20} 
                        color={noiseCancellation ? "#10B981" : "#9CA3AF"} 
                      />
                      <Text style={styles.noiseCancellationText}>
                        {noiseCancellation ? "Chống ồn: Đang BẬT" : "Chống ồn: Đang TẮT"}
                      </Text>
                    </Pressable>
                  )}

                  {/* Mic Area */}
                  {!answered && (
                    <View style={styles.micAreaWrapper}>
                      {isRecording ? (
                        <View style={{ alignItems: 'center', gap: 8 }}>
                          <View style={styles.recordingIndicator}>
                            <View style={styles.recordingPulse} />
                            <Text style={styles.recordingText}>Đang ghi âm...</Text>
                          </View>
                          <Pressable onPress={stopRecording} style={[styles.micRoundBtn, { backgroundColor: '#EF4444' }]}>
                            <DoodleIcon name="stop" size={36} color="white" />
                          </Pressable>
                          <Text style={styles.micHintText}>Nhấn để dừng và chấm điểm</Text>
                        </View>
                      ) : isAnalyzing ? (
                        <View style={styles.analyzingWrapper}>
                          <ActivityIndicator size="large" color="#49B6E5" />
                          <Text style={styles.analyzingText}>AI đang chấm điểm...</Text>
                        </View>
                      ) : (
                        <View style={{ alignItems: 'center', gap: 8 }}>
                          <Pressable onPress={startRecording} style={[styles.micRoundBtn, { backgroundColor: '#49B6E5' }]}>
                            <DoodleIcon name="mic" size={36} color="white" />
                          </Pressable>
                          <Text style={styles.micHintText}>Nhấn để ghi âm</Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Explanation Area for MCQ, Word Pick, and Writing */}
            <View style={styles.bottomArea} />
          </Animated.View>
        </ScrollView>

        {/* Action Footer */}
        {answered && (
          <View style={styles.footer}>
            <Pressable 
              style={[
                styles.nextButton, 
                isCurrentCorrect === true 
                  ? { backgroundColor: '#10B981', borderColor: '#059669' } 
                  : { backgroundColor: '#49B6E5', borderColor: '#0284c7' }
              ]} 
              onPress={goNext}
            >
              <Text style={styles.nextButtonText}>TIẾP THEO</Text>
              <DoodleIcon name="arrow-forward" size={20} color="white" />
            </Pressable>
          </View>
        )}
      </SafeAreaView>

      {isAnalyzing && (
        <View style={styles.loadingOverlay}>
          <DoodleLoading message="AI đang chấm điểm..." />
        </View>
      )}

      {/* ── Recording Consent Modal ── */}
      <RecordingConsentModal
        visible={showConsentModal}
        onDecide={handleConsentDecide}
      />

      {/* ── Pronunciation Model Modal ── */}
      <Modal
        visible={showPronModel}
        transparent
        animationType="slide"
        onRequestClose={closePronModel}
      >
        <Pressable style={styles.pronModalOverlay} onPress={closePronModel}>
          <Pressable style={styles.pronModalSheet} onPress={() => {}}
          >
            {/* Handle */}
            <View style={styles.pronModalHandle} />

            {/* Header */}
            <View style={styles.pronModalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pronModalLabel}>Mô hình phát âm</Text>
                <Text style={styles.pronModalWord}>&quot;{pronWord}&quot;</Text>
              </View>
              <Pressable style={styles.pronModalClose} onPress={closePronModel}>
                <DoodleIcon name="close" size={20} color="white" />
              </Pressable>
            </View>

            {/* 2D Face Viewport */}
            <View style={styles.pronViewport}>
              <MouthViseme
                viseme={pronIsPlaying ? currentViseme : 'rest'}
                faceType={pronFaceType}
                style={styles.pronMouthViseme}
              />
            </View>

            {/* Controls */}
            <View style={styles.pronControls}>
              {/* Play button */}
              <Pressable style={styles.pronPlayBtn} onPress={handlePronModelPlay}>
                <DoodleIcon name={pronIsPlaying || playingPronTTS ? 'stop' : 'play'} size={18} color="white" />
                <Text style={styles.pronPlayBtnText}>{pronIsPlaying || playingPronTTS ? 'Dừng' : 'Phát âm'}</Text>
              </Pressable>

              {/* Regional voice picker */}
              <View style={[styles.pronFaceRow, { marginTop: 8 }]}>
                <Text style={styles.pronSectionLabel}>Giọng vùng miền</Text>
                <View style={styles.pronFaceBtns}>
                  {([{ voice: 'banmai', label: 'BẮC' }, { voice: 'myan', label: 'TRUNG' }, { voice: 'linhsan', label: 'NAM' }]).map(v => (
                    <Pressable
                      key={v.voice}
                      onPress={() => {
                        setSelectedVoice(v.voice);
                        if (pronIsPlaying) { pronStop(); setPlayingPronTTS(false); }
                      }}
                      style={[styles.pronFaceBtn, selectedVoice === v.voice && styles.pronFaceBtnActive]}
                    >
                      <Text style={[styles.pronFaceBtnText, selectedVoice === v.voice && { color: 'white' }]}>{v.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── AI Feedback & Explanation Modal ── */}
      <Modal
        visible={showFeedbackModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFeedbackModal(false)}
      >
        <Pressable style={styles.feedbackModalOverlay} onPress={() => setShowFeedbackModal(false)}>
          <Pressable style={styles.feedbackModalSheet} onPress={(e) => e.stopPropagation()}>
            {/* Header */}
            <View style={[
              styles.feedbackModalHeader,
              isCurrentCorrect === true ? { backgroundColor: '#10B981' } : isCurrentCorrect === false ? { backgroundColor: '#EF4444' } : { backgroundColor: '#49B6E5' }
            ]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <DoodleIcon name="bulb" size={20} color="white" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.feedbackModalLabel}>AI PHẢN HỒI</Text>
                  <Text style={styles.feedbackModalTitle} numberOfLines={1}>
                    {isCurrentCorrect === true ? 'Chính xác!' : isCurrentCorrect === false ? 'Chưa chính xác' : 'Kết quả phát âm'}
                  </Text>
                </View>
              </View>
              <Pressable style={styles.feedbackModalClose} onPress={() => setShowFeedbackModal(false)}>
                <DoodleIcon name="close" size={20} color="white" />
              </Pressable>
            </View>

            {/* Scrollable Content */}
            <ScrollView 
              style={styles.feedbackModalScroll} 
              contentContainerStyle={styles.feedbackModalContent}
              showsVerticalScrollIndicator={true}
            >
              {/* Mascot & Intro */}
              <View style={styles.feedbackMascotRow}>
                <RNImage 
                  source={require('@/assets/images/character.png')} 
                  style={styles.feedbackMascotImage} 
                  resizeMode="contain" 
                />
                <View style={{ flex: 1 }}>
                  {currentCh.mode === 'SPEAKING_READ' && speakingResult ? (
                    <View style={styles.modalScoreBox}>
                      <Text style={styles.modalScoreValue}>{speakingResult.score}</Text>
                      <Text style={styles.modalScoreSlash}>/100 điểm</Text>
                    </View>
                  ) : (
                    <Text style={styles.feedbackMascotBubbleText}>
                      {isCurrentCorrect === true ? 'Bạn làm rất tốt! Hãy xem giải thích bên dưới nhé.' : 'Không sao đâu, hãy xem giải thích để hiểu rõ hơn nhé!'}
                    </Text>
                  )}
                </View>
              </View>

              {/* Speaking Specific Info */}
              {currentCh.mode === 'SPEAKING_READ' && speakingResult && (
                <View style={styles.modalSpeakingDetails}>
                  {speakingResult.transcription ? (
                    <View style={styles.modalTranscriptBox}>
                      <Text style={styles.modalTranscriptLabel}>Từ/câu AI nghe được:</Text>
                      <Text style={styles.modalTranscriptText}>
                        &quot;{speakingResult.transcription.replace(/[.。！？!?.]+$/g, '')}&quot;
                      </Text>
                    </View>
                  ) : null}

                  {speakingResult.wordDetails && speakingResult.wordDetails.length > 0 && (
                    <View style={styles.modalWordDetailsBox}>
                      <Text style={styles.modalTranscriptLabel}>Chi tiết phát âm từng từ:</Text>
                      <View style={styles.modalWordsRow}>
                        {speakingResult.wordDetails.map((wordItem: any, wIndex: number) => {
                          const isWrong = wordItem.status === 'wrong';
                          const isNear = wordItem.status === 'near';
                          const wordColor = isWrong ? '#EF4444' : isNear ? '#F59E0B' : '#10B981';
                          return (
                            <Text 
                              key={wIndex} 
                              style={[
                                styles.alignedWordText, 
                                { color: wordColor, fontSize: 18, fontFamily: 'Nunito-Black' },
                                isWrong && { textDecorationLine: 'underline', textDecorationColor: '#1f2937' }
                              ]}
                            >
                              {wordItem.word}
                            </Text>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Explanation Text */}
              <View style={styles.modalExplanationBox}>
                <Text style={styles.modalExplanationLabel}>Lời khuyên & Giải thích:</Text>
                <Text style={styles.modalExplanationText}>
                  {currentCh.mode === 'SPEAKING_READ' && speakingResult 
                    ? speakingResult.feedback 
                    : (explanation || (isCurrentCorrect ? 'Đáp án của bạn là CHÍNH XÁC. Chúc mừng!' : 'Đáp án của bạn chưa đúng. Hãy cố gắng lần sau nhé!'))
                  }
                </Text>
              </View>

              {/* Regional Voices Player */}
              {!explaining && (currentCh.correctSentence || currentCh.transcript || currentCh.content) && (
                <View style={styles.modalRegionalTTS}>
                  <Text style={styles.modalRegionalTitle}>Nghe phát âm chuẩn các giọng vùng miền:</Text>
                  <View style={styles.modalRegionalButtons}>
                    {['banmai', 'myan', 'linhsan'].map((voice, index) => {
                      const regionLabel = ['BẮC', 'TRUNG', 'NAM'][index];
                      return (
                        <Pressable 
                          key={voice} 
                          style={[
                            styles.modalRegionalBtn,
                            playingVoice === voice && { backgroundColor: '#FCD34D' }
                          ]}
                          disabled={playingVoice !== null}
                          onPress={() => playRegionalTTS(currentCh.correctSentence || currentCh.transcript || currentCh.content, voice)}
                        >
                          {playingVoice === voice ? (
                            <ActivityIndicator size="small" color="#1f2937" />
                          ) : (
                            <Text style={styles.modalRegionalBtnText}>{regionLabel}</Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </ScrollView>

            {/* OK Button */}
            <View style={styles.feedbackModalFooter}>
              <Pressable style={styles.modalOkBtn} onPress={() => setShowFeedbackModal(false)}>
                <Text style={styles.modalOkBtnText}>ĐÃ HIỂU</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FDF5E6',
  },
  safeArea: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDF5E6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#1f2937',
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  headerNumberBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#1f2937',
    backgroundColor: '#F43F5E',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  headerNumberText: {
    color: 'white',
    fontFamily: 'Nunito-Black',
    fontSize: 18,
  },
  progressBarBg: {
    flex: 1,
    height: 16,
    backgroundColor: 'white',
    borderWidth: 3,
    borderColor: '#1f2937',
    borderRadius: 8,
    overflow: 'hidden',
    padding: 1,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#1f2937',
    borderRadius: 4,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#1f2937',
    gap: 4,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  scoreText: {
    fontFamily: 'Nunito-Black',
    fontSize: 14,
    color: '#F43F5E',
  },
  mainContent: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 120,
  },
  challengeContainer: {
    flex: 1,
  },
  topInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  skillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  skillBadgeText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    textTransform: 'uppercase',
  },
  questionCard: {
    backgroundColor: 'white',
    borderWidth: 3.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    shadowColor: '#1f2937',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    minHeight: 120,
    justifyContent: 'center',
    position: 'relative',
    marginTop: 16,
    marginBottom: 16,
    elevation: 4,
  },
  questionBadge: {
    backgroundColor: '#FFC107',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    position: 'absolute',
    top: -16,
    left: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  questionBadgeText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  questionText: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    lineHeight: 28,
    textAlign: 'center',
  },
  playButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  questionImageCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    overflow: 'hidden',
    marginBottom: 16,
    height: 180,
    elevation: 3,
  },
  questionImage: {
    width: '100%',
    height: '100%',
  },
  optionsArea: {
    marginVertical: 8,
  },
  optionsGrid: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1f2937',
    gap: 12,
  },
  optionDefault: {
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  optionSelected: {
    backgroundColor: '#E1F5FE',
    borderColor: '#49B6E5',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  optionCorrect: {
    backgroundColor: '#E8F5E9',
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  optionWrong: {
    backgroundColor: '#FCE8E8',
    borderColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  optionIndex: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  optionIndexSelected: {
    backgroundColor: '#49B6E5',
    borderColor: '#1f2937',
  },
  optionIndexCorrect: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  optionIndexWrong: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  optionIndexText: {
    fontFamily: 'Nunito-Black',
    fontSize: 14,
    color: '#1f2937',
  },
  optionText: {
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: '#1f2937',
    flex: 1,
  },
  wrongWordContainer: {
    marginTop: 8,
  },
  wrongWordHint: {
    fontSize: 14,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    marginBottom: 12,
  },
  wrongWordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  wordCard: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#1f2937',
  },
  wordDefault: {
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  wordSelected: {
    backgroundColor: '#E1F5FE',
    borderColor: '#49B6E5',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  wordCorrect: {
    backgroundColor: '#E8F5E9',
    borderColor: '#10B981',
    shadowColor: '#059669',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  wordWrong: {
    backgroundColor: '#FCE8E8',
    borderColor: '#EF4444',
    shadowColor: '#E11D48',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  wordText: {
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: '#1f2937',
  },
  writingContainer: {
    marginTop: 8,
    gap: 16,
  },
  sentenceCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  sentenceText: {
    fontSize: 18,
    fontFamily: 'Nunito-Bold',
    color: '#1f2937',
    lineHeight: 28,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  blankSpace: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1f2937',
    marginHorizontal: 4,
    minWidth: 80,
    textAlign: 'center',
    fontFamily: 'Nunito-Black',
  },
  blankDefault: {
    backgroundColor: '#E1F5FE',
    borderColor: '#49B6E5',
    color: '#49B6E5',
  },
  blankCorrect: {
    backgroundColor: '#E8F5E9',
    borderColor: '#10B981',
    color: '#059669',
  },
  blankWrong: {
    backgroundColor: '#FCE8E8',
    borderColor: '#EF4444',
    color: '#E11D48',
  },
  inputWrapper: {
    position: 'relative',
  },
  writingInput: {
    backgroundColor: 'white',
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#1f2937',
    padding: 16,
    paddingLeft: 48,
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    minHeight: 60,
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    top: 16,
  },
  submitButton: {
    backgroundColor: '#49B6E5',
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#1f2937',
    alignItems: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  speakingContainer: {
    width: '100%',
    gap: 16,
  },
  speakingTargetCard: {
    backgroundColor: '#49B6E5',
    borderWidth: 3.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#1f2937',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    width: '100%',
    alignItems: 'center',
    position: 'relative',
    elevation: 4,
  },
  speakingLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontFamily: 'Nunito-Black',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  speakingTextText: {
    color: 'white',
    fontFamily: 'Nunito-Black',
    fontSize: 24,
    textAlign: 'center',
    lineHeight: 32,
    fontStyle: 'italic',
  },
  speakingMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 16,
  },
  ipaWrapper: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  ipaTextText: {
    color: '#D97706',
    fontFamily: 'Nunito-Black',
    fontSize: 13,
  },
  speakingVolumeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  speakingListenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  speakingListenBadgeText: {
    fontSize: 13,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  noiseCancellationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'white',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    marginTop: 8,
  },
  noiseCancellationText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  micAreaWrapper: {
    alignItems: 'center',
    marginVertical: 16,
  },
  micRoundBtn: {
    width: 96,
    height: 96,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  micHintText: {
    fontSize: 14,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginTop: 10,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  recordingPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  recordingText: {
    fontSize: 13,
    fontFamily: 'Nunito-Black',
    color: '#EF4444',
  },
  analyzingWrapper: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    padding: 16,
  },
  analyzingText: {
    fontSize: 14,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
  },
  speakingResultCard: {
    backgroundColor: 'white',
    borderWidth: 3.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#1f2937',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    width: '100%',
    marginTop: 8,
  },
  speakingResultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  speakingStatusIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakingResultTitle: {
    fontSize: 18,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  speakingResultSub: {
    fontSize: 10,
    fontFamily: 'Nunito-Bold',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  speakingScoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: '#1f2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#1f2937',
  },
  speakingScoreText: {
    fontSize: 22,
    fontFamily: 'Nunito-Black',
    color: 'white',
    fontStyle: 'italic',
  },
  speakingScoreSlash: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    fontFamily: 'Nunito-Bold',
    marginLeft: 1,
  },
  transcriptionBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  transcriptionLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#94A3B8',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  transcriptionText: {
    fontSize: 18,
    fontFamily: 'Nunito-Bold',
    color: '#1f2937',
    fontStyle: 'italic',
  },
  wordDetailsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  alignedWordText: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    fontStyle: 'italic',
  },
  aiAdviceBox: {
    backgroundColor: 'rgba(73, 182, 229, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(73, 182, 229, 0.2)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  aiAdviceLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#49B6E5',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  aiAdviceText: {
    fontSize: 13,
    fontFamily: 'Nunito-Bold',
    color: '#475569',
    lineHeight: 18,
  },
  toggleSuggestionText: {
    marginTop: 6,
    color: '#49B6E5',
    fontFamily: 'Nunito-Black',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    marginTop: 16,
  },
  retryBtnText: {
    fontSize: 14,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  bottomArea: {
    minHeight: 80,
    marginTop: 10,
  },
  mascotExplanationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  mascotContainer: {
    width: 70,
    height: 100,
    justifyContent: 'flex-end',
  },
  mascotImage: {
    width: 70,
    height: 100,
  },
  explanationBubble: {
    flex: 1,
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    position: 'relative',
    marginBottom: 4,
    elevation: 3,
  },
  explanationBubbleCorrect: {
    backgroundColor: '#DCFCE7',
    borderColor: '#059669',
    shadowColor: '#059669',
  },
  explanationBubbleWrong: {
    backgroundColor: '#FEE2E2',
    borderColor: '#E11D48',
    shadowColor: '#E11D48',
  },
  explanationBubbleArrowRotated: {
    position: 'absolute',
    left: -7,
    bottom: 16,
    width: 14,
    height: 14,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    transform: [{ rotate: '45deg' }],
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  explanationTitle: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    textTransform: 'uppercase',
  },
  explanationText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    fontFamily: 'Nunito-Bold',
  },
  regionalTTSWrapper: {
    marginTop: 12,
    borderTopWidth: 2,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
    paddingTop: 10,
    gap: 6,
  },
  regionalTTSTitle: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    textTransform: 'uppercase',
  },
  regionalTTSButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  regionalBtn: {
    flex: 1,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  regionalBtnText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 3,
    borderTopColor: '#1f2937',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 3,
    gap: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Nunito-Black',
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Nunito-Bold',
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  resultEmoji: {
    fontSize: 72,
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 32,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginBottom: 8,
  },
  resultSub: {
    fontSize: 16,
    color: '#64748B',
    fontFamily: 'Nunito-Bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  starsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 40,
  },
  starWrapper: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  starEarned: {
    backgroundColor: '#FEF3C7',
    shadowColor: '#F59E0B',
  },
  starEmpty: {
    backgroundColor: '#F3F4F6',
    shadowColor: '#D1D5DB',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    borderWidth: 3.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'Nunito-Black',
  },
  statLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    marginTop: 4,
  },
  resultFooter: {
    marginTop: 'auto',
    width: '100%',
    gap: 12,
    paddingTop: 40,
  },
  accentButton: {
    width: '100%',
    height: 60,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1f2937',
    backgroundColor: '#49B6E5',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 3,
  },
  accentButtonText: {
    fontSize: 18,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  resultActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  secondaryActionBtn: {
    height: 56,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#1f2937',
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  secondaryActionText: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(253, 245, 230, 0.95)',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // --- "Xem mô hình phát âm" button in question card (all question types) ---
  pronModelCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#49B6E5',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 0,
    elevation: 2,
  },
  pronModelCardBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#49B6E5',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  // --- Pronunciation Model Button (inside speaking card) ---
  pronModelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pronModelBtnText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: 'white',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // --- Pronunciation Model Modal ---
  pronModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pronModalSheet: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    width: '90%',
    paddingBottom: 24,
    shadowColor: '#1f2937',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 16,
    overflow: 'hidden',
  },
  pronModalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  pronModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#49B6E5',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#1f2937',
  },
  pronModalLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: 'rgba(255,255,255,0.75)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  pronModalWord: {
    fontSize: 22,
    fontFamily: 'Nunito-Black',
    color: 'white',
    fontStyle: 'italic',
  },
  pronModalClose: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pronViewport: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 2,
    borderBottomColor: '#F1F5F9',
    position: 'relative',
  },
  pronMouthViseme: {
    width: 200,
    height: 200,
  },
  pronVisemeLabel: {
    position: 'absolute',
    bottom: 10,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 3,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  pronVisemeLabelText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#49B6E5',
  },
  pronControls: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  pronSectionLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  pronFaceRow: {
    gap: 4,
  },
  pronFaceBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  pronFaceBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  pronFaceBtnActive: {
    backgroundColor: '#49B6E5',
  },
  pronFaceBtnText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  pronPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    backgroundColor: '#49B6E5',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  pronPlayBtnText: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  floatingTimer: {
    position: 'absolute',
    top: 76,
    right: 16,
    zIndex: 99,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  timerNormal: {
    backgroundColor: '#49B6E5',
  },
  timerDanger: {
    backgroundColor: '#EF4444',
  },
  floatingTimerText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    fontStyle: 'italic',
  },
  achievementBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 3,
    borderColor: '#1f2937',
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    width: '100%',
    marginTop: 24,
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  achievementIconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  achievementTag: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#D97706',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  achievementName: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  feedbackCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ECFDF5',
    borderWidth: 2,
    borderColor: '#10B981',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 0,
    elevation: 2,
  },
  feedbackCardBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#10B981',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  retryCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#4B5563',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 0,
    elevation: 2,
  },
  retryCardBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#4B5563',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  // --- AI Feedback Modal ---
  feedbackModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackModalSheet: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#1f2937',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 16,
    overflow: 'hidden',
  },
  feedbackModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#1f2937',
  },
  feedbackModalLabel: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: 'rgba(255,255,255,0.85)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  feedbackModalTitle: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  feedbackModalClose: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackModalScroll: {
    paddingHorizontal: 20,
  },
  feedbackModalContent: {
    paddingVertical: 16,
    gap: 16,
  },
  feedbackMascotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  feedbackMascotImage: {
    width: 60,
    height: 60,
  },
  feedbackMascotBubbleText: {
    fontSize: 14,
    fontFamily: 'Nunito-Black',
    color: '#374151',
  },
  modalScoreBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  modalScoreValue: {
    fontSize: 32,
    fontFamily: 'Nunito-Black',
    color: '#49B6E5',
  },
  modalScoreSlash: {
    fontSize: 14,
    fontFamily: 'Nunito-Black',
    color: '#9CA3AF',
    marginLeft: 4,
  },
  modalSpeakingDetails: {
    gap: 12,
  },
  modalTranscriptBox: {
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  modalTranscriptLabel: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#92400E',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  modalTranscriptText: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    color: '#78350F',
    fontStyle: 'italic',
  },
  modalWordDetailsBox: {
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  modalWordsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  modalExplanationBox: {
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
  },
  modalExplanationLabel: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#1E40AF',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  modalExplanationText: {
    fontSize: 14,
    color: '#1E3A8A',
    lineHeight: 20,
    fontWeight: '700',
  },
  modalRegionalTTS: {
    gap: 8,
  },
  modalRegionalTitle: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#4B5563',
  },
  modalRegionalButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  modalRegionalBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    backgroundColor: 'white',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  modalRegionalBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  feedbackModalFooter: {
    padding: 20,
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  modalOkBtn: {
    height: 48,
    backgroundColor: '#49B6E5',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  modalOkBtnText: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  questionInstructionText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
    textAlign: 'center',
  },
  listeningPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    position: 'relative',
  },
  listeningCounterBubble: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listeningCounterText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'Nunito-Black',
  },
  listeningStatusText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
    textTransform: 'uppercase',
    marginTop: 4,
  },
});
