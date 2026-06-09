import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { Audio } from 'expo-av';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { formatAudioUri } from '@/services/audio';
import { useGameStore } from '@/store/useGameStore';

export default function DailyChallengeScreen() {
  const router = useRouter();
  const { user } = useGameStore();

  const [challenges, setChallenges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState<Record<string, any>>({});
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  
  // Audio & TTS States
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  const load = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];

      // Try loading cached progress from AsyncStorage first for immediate user feedback
      try {
        const stored = await AsyncStorage.getItem('speakvn_daily_completed');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.date === todayStr && Array.isArray(parsed.ids)) {
            setCompletedIds(new Set(parsed.ids.map(String)));
          }
        }
      } catch (e) {
        console.warn('Failed to load completed challenges from AsyncStorage:', e);
      }

      const [challengesRes, completedRes] = await Promise.all([
        apiService.getDailyChallenges(),
        apiService.getCompletedDailyChallenges(),
      ]);

      if (challengesRes.success && challengesRes.data) {
        setChallenges(Array.isArray(challengesRes.data) ? challengesRes.data : []);
      }

      if (completedRes.success && completedRes.data) {
        const dbIds = completedRes.data.map(String);
        setCompletedIds(new Set(dbIds));
        // Cache to AsyncStorage
        try {
          await AsyncStorage.setItem('speakvn_daily_completed', JSON.stringify({
            date: todayStr,
            ids: dbIds
          }));
        } catch (e) {
          console.warn('Failed to save completed challenges to AsyncStorage:', e);
        }
      }
    } catch (error) {
      console.error('Error loading daily challenges:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  const startRecording = async (idx: number) => {
    setActiveIdx(idx);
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

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (uri) setRecordedUri(uri);
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể lưu ghi âm.');
      setActiveIdx(null);
    }
  };

  const submitAudio = async () => {
    if (!recordedUri || activeIdx === null) return;
    setAnalyzing(true);
    try {
      const ch = challenges[activeIdx];
      const dialect = (user?.region || 'SOUTH').substring(0, 3).toUpperCase() === 'NOR' ? 'BAC' : 
                      (user?.region || 'SOUTH').substring(0, 3).toUpperCase() === 'CEN' ? 'TRUNG' : 'NAM';

      const res = await apiService.submitDailyChallenge(ch.id, recordedUri, dialect);
      if (res.success && res.data) {
        const d = res.data;
        setResults(prev => ({ ...prev, [ch.id]: d }));
        
        // Only set as completed if evaluation was successful (accuracy >= 80 or isCorrect is true)
        const evaluation = d.evaluation || {};
        const isCorrect = evaluation.isCorrect || 
          (evaluation.accuracy !== undefined && ((evaluation.accuracy > 1 ? evaluation.accuracy : evaluation.accuracy * 100) >= 80));
        
        if (isCorrect) {
          setCompletedIds(prev => {
            const next = new Set([...prev, ch.id]);
            const todayStr = new Date().toISOString().split('T')[0];
            AsyncStorage.setItem('speakvn_daily_completed', JSON.stringify({
              date: todayStr,
              ids: Array.from(next)
            })).catch(err => console.error('Failed to save completed daily challenges to AsyncStorage:', err));
            return next;
          });
        }
        
      } else {
        throw new Error(res.error || res.data?.message || 'Nộp bài thất bại');
      }
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể nộp bài.');
    } finally {
      setAnalyzing(false);
      setActiveIdx(null);
      setRecordedUri(null);
    }
  };




  const completedCount = completedIds.size;
  const totalCount = challenges.length;

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FDF5E6' }}>
      <DoodleLoading message="Đang tải thử thách hôm nay..." />
    </View>
  );

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1f2937" strokeWidth="0.5" opacity="0.08" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#g)" />
          </Svg>
        </View>

        <View style={s.headerWeb}>
          <Pressable onPress={() => router.back()} style={s.backBtnWeb}>
            <DoodleIcon name="arrow-back" size={24} color="#1f2937" />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => { setRefreshing(true); load(); }} style={s.refreshBtnWeb}>
            <DoodleIcon name="refresh" size={20} color="#1f2937" />
          </Pressable>
        </View>

        <ScrollView 
          contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#49B6E5" />}
        >
          {/* Hero Section */}
          <View style={s.heroCardWeb}>
            <View style={s.heroTopWeb}>
              <View style={{ flex: 1 }}>
                <View style={s.heroTagWeb}>
                  <Text style={s.heroTagTextWeb}>NHIỆM VỤ HÀNG NGÀY</Text>
                </View>
                <Text style={s.heroTitleWeb}>THỬ THÁCH PHÁT ÂM HÔM NAY</Text>
                <Text style={s.heroDescWeb}>Đọc to các mẫu câu dưới đây. Đạt độ chính xác từ 80% trở lên để vượt qua.</Text>
              </View>
              <View style={s.progressCardWeb}>
                <Text style={s.progressLabelWeb}>TIẾN ĐỘ THỬ THÁCH</Text>
                <Text style={s.progressValWeb}>{completedCount} / {totalCount || 3} HOÀN THÀNH</Text>
              </View>
            </View>
            {completedCount === totalCount && totalCount > 0 && (
              <View style={s.bonusAlertWeb}>
                <Text style={{ fontSize: 20 }}>🎉</Text>
                <Text style={s.bonusTextWeb}>Tuyệt vời! Bạn đã hoàn thành tất cả thử thách hôm nay!</Text>
              </View>
            )}
          </View>

          {/* Challenges List */}
          {challenges.length === 0 ? (
            <View style={s.empty}>
              <Text style={{ fontSize: 48 }}>📭</Text>
              <Text style={s.emptyTitle}>Không có thử thách hôm nay</Text>
              <Text style={s.emptyDesc}>Quay lại vào ngày mai nhé!</Text>
            </View>
          ) : challenges.map((ch, i) => {
            const isDone = completedIds.has(ch.id);
            const res = results[ch.id];
            const isActive = activeIdx === i;
            const accuracy = res ? (res.evaluation?.accuracy ?? res.accuracy ?? res.score ?? 0) : 0;
            const displayAcc = accuracy <= 1 && accuracy > 0 ? Math.round(accuracy * 100) : Math.round(accuracy);
            const isGood = displayAcc >= 70;
            
            const evaluation = res?.evaluation || res;
            const feedbackText = evaluation?.feedback || evaluation?.suggestion;
            const transcribedText = evaluation?.transcribedText || evaluation?.azureTranscript || evaluation?.transcription || '';
            const wordDetails = evaluation?.word_details || evaluation?.wordDetails || [];

            const sentenceText = ch.contentText || ch.challengeText || ch.content || ch.text || '—';
            const meta = typeof ch.metadataJson === 'string' ? JSON.parse(ch.metadataJson) : (ch.metadataJson ?? {});

            const ipaText = ch.ipaText || meta.ipaText || meta.ipa_text || null;

            return (
              <View key={ch.id} style={[s.challengeCardWeb, isDone && s.challengeCardWebDone]}>
                <View style={{ position: 'relative' }}>
                  <Text style={s.challengeTagWeb}>CÂU HỎI {i + 1}</Text>
                  
                  {/* Sentence card with Play button */}
                  <View style={s.sentenceBox}>
                    <Text style={s.challengeSentenceWeb}>"{sentenceText}"</Text>
                    {ipaText && (
                      <View style={s.ipaPill}>
                        <Text style={s.ipaPillText}>/{ipaText}/</Text>
                      </View>
                    )}
                    

                  </View>
                </View>

                {/* AI Result Details */}
                {res && (
                  <View style={[
                    s.resultBox, 
                    { borderColor: isGood ? '#10b981' : '#f43f5e', shadowColor: isGood ? '#10b981' : '#f43f5e' }
                  ]}>
                    <View style={s.resultHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <DoodleIcon name={isGood ? "checkmark-circle" : "close-circle"} size={20} color={isGood ? "#10B981" : "#EF4444"} />
                        <Text style={s.resultLabel}>AI FEEDBACK</Text>
                      </View>
                      <View style={[s.accBadge, { backgroundColor: isGood ? '#d1fae5' : '#fee2e2', borderColor: isGood ? '#059669' : '#e11d48' }]}>
                        <Text style={[s.accBadgeText, { color: isGood ? '#047857' : '#e11d48' }]}>{displayAcc}/100</Text>
                      </View>
                    </View>

                    <View style={s.resultDivider} />
                    
                    <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled showsVerticalScrollIndicator={true}>
                      {transcribedText ? (
                        <View style={s.resultDetailSection}>
                          <Text style={s.transcribedLabel}>Văn bản nhận diện:</Text>
                          <Text style={s.transcribedText}>"{transcribedText.replace(/[.。！？!?.]+$/g, '')}"</Text>
                        </View>
                      ) : null}

                      {/* Aligned Words highlight */}
                      {wordDetails && wordDetails.length > 0 && (
                        <View style={s.wordHighlightsRow}>
                          {wordDetails.map((wordItem: any, wIdx: number) => {
                            const isWrong = wordItem.status === 'wrong';
                            const isNear = wordItem.status === 'near';
                            const wordColor = isWrong ? '#EF4444' : isNear ? '#F59E0B' : '#10B981';
                            return (
                              <Text 
                                key={wIdx} 
                                style={[
                                  s.alignedWord,
                                  { color: wordColor },
                                  isWrong && { textDecorationLine: 'underline', textDecorationColor: '#1f2937' }
                                ]}
                              >
                                {wordItem.word}
                              </Text>
                            );
                          })}
                        </View>
                      )}

                      {feedbackText ? (
                        <View style={[s.resultDetailSection, { marginTop: 8 }]}>
                          <Text style={s.transcribedLabel}>Lời khuyên:</Text>
                          <Text style={s.feedTextContent}>{feedbackText}</Text>
                        </View>
                      ) : null}
                    </ScrollView>
                  </View>
                )}

                <View style={s.challengeFooterWeb}>
                  {isDone ? (
                    <View style={s.doneBadgeWeb}>
                      <Text style={s.doneBadgeTextWeb}>ĐÃ HOÀN THÀNH</Text>
                    </View>
                  ) : (
                    <View style={s.micAreaWeb}>
                      {isActive && isRecording ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <View style={s.recordingIndicator}>
                            <View style={s.recordingDot} />
                            <Text style={s.recordingText}>Đang ghi âm...</Text>
                          </View>
                          <Pressable onPress={stopRecording} style={[s.micBtnWeb, { backgroundColor: '#EF4444' }]}>
                            <DoodleIcon name="stop" size={20} color="white" />
                          </Pressable>
                        </View>
                      ) : isActive && recordedUri ? (
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                          <Pressable onPress={() => { setRecordedUri(null); startRecording(i); }} style={[s.micBtnWeb, { backgroundColor: 'white' }]}>
                            <DoodleIcon name="refresh" size={20} color="#1f2937" />
                          </Pressable>
                          <Pressable onPress={submitAudio} style={[s.micBtnWeb, { backgroundColor: '#10B981' }]}>
                            <DoodleIcon name="send" size={16} color="white" />
                            <Text style={[s.micBtnTextWeb, { color: 'white' }]}>NỘP BÀI</Text>
                          </Pressable>
                        </View>
                      ) : isActive && analyzing ? (
                        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, backgroundColor: 'white', borderRadius: 20, borderWidth: 2, borderColor: '#1f2937' }}>
                          <ActivityIndicator color="#1f2937" size="small" />
                          <Text style={{ fontSize: 12, fontWeight: '900', color: '#1f2937' }}>ĐANG PHÂN TÍCH</Text>
                        </View>
                      ) : (
                        <Pressable onPress={() => { setRecordedUri(null); startRecording(i); }} style={s.micBtnWeb}>
                          <DoodleIcon name="mic" size={20} color="#1f2937" />
                          <Text style={s.micBtnTextWeb}>LUYỆN PHÁT ÂM</Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                  <Text style={s.diffTagWeb}>Độ khó: {ch.difficultyTag || 'DỄ'}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {analyzing && (
        <View style={s.loadingOverlay}>
          <DoodleLoading message="AI đang chấm điểm..." />
        </View>
      )}
    </View>
  );
}

const s: any = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#FDF5E6' 
  },
  empty: { 
    paddingVertical: 60, 
    alignItems: 'center', 
    gap: 10 
  },
  emptyTitle: { 
    fontSize: 18, 
    fontWeight: '900', 
    color: '#1f2937' 
  },
  emptyDesc: { 
    fontSize: 13, 
    fontWeight: '700', 
    color: '#64748B' 
  },
  resultBox: { 
    backgroundColor: 'white', 
    borderRadius: 20, 
    padding: 16, 
    borderWidth: 3, 
    borderColor: '#1f2937',
    marginTop: 16,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  resultHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 12 
  },
  resultLabel: { 
    fontSize: 12, 
    fontWeight: '900', 
    color: '#1f2937',
    letterSpacing: 1 
  },
  accBadge: { 
    borderRadius: 12, 
    borderWidth: 2, 
    borderColor: '#1f2937',
    paddingHorizontal: 10, 
    paddingVertical: 4 
  },
  accBadgeText: { 
    fontSize: 12, 
    fontWeight: '900' 
  },
  resultDivider: { 
    height: 2, 
    backgroundColor: '#1f2937', 
    marginBottom: 12 
  },
  resultDetailSection: {
    marginBottom: 10,
  },
  transcribedLabel: { 
    fontSize: 11, 
    fontWeight: '900', 
    color: '#94A3B8', 
    textTransform: 'uppercase',
    marginBottom: 2 
  },
  transcribedText: { 
    fontSize: 16,
    color: '#1f2937', 
    fontWeight: '800',
    fontStyle: 'italic',
  },
  wordHighlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 10,
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  alignedWord: {
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  feedTextContent: { 
    fontSize: 14,
    color: '#334155', 
    fontWeight: '700',
    lineHeight: 20,
  },
  recordingIndicator: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    backgroundColor: '#FEF2F2', 
    borderRadius: 12, 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderWidth: 2, 
    borderColor: '#EF4444' 
  },
  recordingDot: { 
    width: 8, 
    height: 8, 
    borderRadius: 4, 
    backgroundColor: '#EF4444' 
  },
  recordingText: { 
    fontSize: 12, 
    fontWeight: '900', 
    color: '#EF4444' 
  },

  // Web Styles Additions
  headerWeb: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingLeft: 16,
    paddingRight: 24, // Shift left to clear the vertical scrollbar overlay
    paddingTop: 16, 
    paddingBottom: 8 
  },
  backBtnWeb: { 
    width: 44, 
    height: 44, 
    borderRadius: 12, 
    backgroundColor: 'white', 
    borderWidth: 3, 
    borderColor: '#1f2937', 
    alignItems: 'center', 
    justifyContent: 'center', 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 3, height: 3 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 3,
  },
  refreshBtnWeb: { 
    width: 44, 
    height: 44, 
    borderRadius: 12, 
    backgroundColor: 'white', 
    borderWidth: 3, 
    borderColor: '#1f2937', 
    alignItems: 'center', 
    justifyContent: 'center', 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 3, height: 3 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 3,
  },
  heroCardWeb: { 
    backgroundColor: 'white', 
    borderRadius: 24, 
    borderWidth: 3.5, 
    borderColor: '#1f2937', 
    padding: 20, 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 6, height: 6 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 4,
  },
  heroTopWeb: { 
    flexDirection: 'column', 
    gap: 16 
  },
  heroTagWeb: { 
    alignSelf: 'flex-start', 
    backgroundColor: '#FEF08A', 
    borderWidth: 2.5, 
    borderColor: '#1f2937', 
    borderRadius: 12, 
    paddingHorizontal: 12, 
    paddingVertical: 4, 
    marginBottom: 8 
  },
  heroTagTextWeb: { 
    fontSize: 10, 
    fontWeight: '900', 
    color: '#1f2937', 
    letterSpacing: 1 
  },
  heroTitleWeb: { 
    fontSize: 22, 
    fontWeight: '900', 
    color: '#1f2937', 
    marginBottom: 8, 
    lineHeight: 28 
  },
  heroDescWeb: { 
    fontSize: 13, 
    color: '#64748B', 
    lineHeight: 20, 
    fontWeight: '700' 
  },
  progressCardWeb: { 
    backgroundColor: '#7dd3fc', 
    borderRadius: 16, 
    borderWidth: 3, 
    borderColor: '#1f2937', 
    padding: 12, 
    alignItems: 'center', 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 3, height: 3 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 2,
  },
  progressLabelWeb: { 
    fontSize: 10, 
    fontWeight: '900', 
    color: '#1f2937', 
    letterSpacing: 1, 
    marginBottom: 4 
  },
  progressValWeb: { 
    fontSize: 18, 
    fontWeight: '900', 
    color: '#1f2937' 
  },
  bonusAlertWeb: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    backgroundColor: '#FFF7ED', 
    borderRadius: 16, 
    padding: 12, 
    borderWidth: 2.5, 
    borderColor: '#1f2937', 
    marginTop: 16 
  },
  bonusTextWeb: { 
    fontSize: 13, 
    fontWeight: '900', 
    color: '#D97706' 
  },
  
  challengeCardWeb: { 
    backgroundColor: 'white', 
    borderRadius: 24, 
    borderWidth: 3.5, 
    borderColor: '#1f2937', 
    padding: 20, 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 5, height: 5 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 3,
  },
  challengeCardWebDone: { 
    backgroundColor: '#E8F5E9',
    borderColor: '#10B981',
    shadowColor: '#10B981',
  },
  challengeTagWeb: { 
    fontSize: 10, 
    fontWeight: '900', 
    color: '#64748B', 
    letterSpacing: 1, 
    marginBottom: 8 
  },
  sentenceBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    padding: 16,
    marginBottom: 12,
  },
  challengeSentenceWeb: { 
    fontSize: 20, 
    fontWeight: '900', 
    color: '#1f2937', 
    lineHeight: 28, 
    textAlign: 'center',
    fontStyle: 'italic',
  },
  ipaPill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginTop: 6,
  },
  ipaPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },


  challengeFooterWeb: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginTop: 20, 
    flexWrap: 'wrap', 
    gap: 12 
  },
  doneBadgeWeb: { 
    backgroundColor: '#10B981', 
    borderRadius: 16, 
    borderWidth: 2.5, 
    borderColor: '#1f2937', 
    paddingHorizontal: 14, 
    paddingVertical: 6,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  doneBadgeTextWeb: { 
    fontSize: 11, 
    fontWeight: '900', 
    color: 'white' 
  },
  micAreaWeb: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8 
  },
  micBtnWeb: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    backgroundColor: '#49B6E5', 
    borderRadius: 16, 
    borderWidth: 2.5, 
    borderColor: '#1f2937', 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    shadowColor: '#1f2937', 
    shadowOffset: { width: 2, height: 2 }, 
    shadowOpacity: 1, 
    shadowRadius: 0,
    elevation: 2,
  },
  micBtnTextWeb: { 
    fontSize: 11, 
    fontWeight: '900', 
    color: '#1f2937' 
  },
  diffTagWeb: { 
    fontSize: 11, 
    fontWeight: '900', 
    color: '#64748B', 
    textTransform: 'uppercase' 
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(253, 245, 230, 0.95)',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
