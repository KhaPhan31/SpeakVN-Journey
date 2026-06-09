import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  Alert, ActivityIndicator, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { Audio } from 'expo-av';
import Svg, { Path, Defs, Pattern, Rect, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { useGameStore } from '@/store/useGameStore';
import { formatAudioUri } from '@/services/audio';

const REGIONS = [
  {
    id: 'NORTH',
    name: 'Miền Bắc',
    tagline: 'Thanh lịch & Chuẩn mực',
    emoji: '🏛️',
    desc: 'Chinh phục phát âm chuẩn — nền tảng của tiếng Việt quy chuẩn.',
    color: '#49B6E5',
    photo: require('../assets/images/mienbac.png'),
    gradient: ['#49B6E5', '#3b82f6'],
  },
  {
    id: 'CENTRAL',
    name: 'Miền Trung',
    tagline: 'Nồng hậu & Di sản',
    emoji: '🏯',
    desc: 'Khám phá giọng nói đặc trưng vùng đất cố đô và di sản văn hoá.',
    color: '#f97316',
    photo: require('../assets/images/mientrung.png'),
    gradient: ['#f97316', '#f59e0b'],
  },
  {
    id: 'SOUTH',
    name: 'Miền Nam',
    tagline: 'Sôi động & Cởi mở',
    emoji: '🌆',
    desc: 'Làm quen với giọng Nam năng động, cởi mở và thân thiện.',
    color: '#10b981',
    photo: require('../assets/images/miennam.png'),
    gradient: ['#10b981', '#14b8a6'],
  },
];

export default function EntryTestScreen() {
  const router = useRouter();
  const { user, logout, setUser } = useGameStore();

  const [phase, setPhase] = useState<'region' | 'test' | 'result'>('region');
  const [region, setRegion] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stepResult, setStepResult] = useState<any>(null);
  const [stepResults, setStepResults] = useState<any[]>([]);
  const [finalData, setFinalData] = useState<any>(null);
  const [hasExitedTest, setHasExitedTest] = useState(false);
  const [errorTags, setErrorTags] = useState<any[]>([]);

  const performLogout = async () => {
    try {
      const { storageService } = await import('@/services/storage');
      const rt = await storageService.getRefreshToken();
      if (rt) await apiService.logout(rt);
      await storageService.clearAll();
    } catch (e) {
      console.error(e);
    } finally {
      await logout();
      router.replace('/(auth)/login' as any);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất không?',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Đăng xuất', 
          style: 'destructive',
          onPress: performLogout
        }
      ]
    );
  };

  const handleExitTest = () => {
    Alert.alert(
      'Thoát bài kiểm tra?',
      'Nếu thoát bây giờ, toàn bộ tiến trình làm bài của bạn sẽ không được lưu. Bạn muốn làm gì?',
      [
        { text: 'Ở lại', style: 'cancel' },
        { 
          text: 'Thoát làm bài', 
          style: 'destructive',
          onPress: () => {
            setHasExitedTest(true);
            setPhase('region');
            setRegion('');
            setQuestions([]);
            setIdx(0);
            setStepResult(null);
            setStepResults([]);
          }
        },
        {
          text: 'Đăng xuất',
          style: 'default',
          onPress: async () => {
            setPhase('region');
            setRegion('');
            setQuestions([]);
            setIdx(0);
            setStepResult(null);
            setStepResults([]);
            await performLogout();
          }
        }
      ]
    );
  };

  const startTest = async (r: string) => {
    setRegion(r);
    setLoading(true);
    try {
      const res = await apiService.getPlacementSet(r);
      if (res.success && res.data) {
        setQuestions(Array.isArray(res.data) ? res.data : []);
        setPhase('test');
      } else {
        Alert.alert('Lỗi', 'Không thể tải câu hỏi. Thử lại sau.');
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể kết nối server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.hasDoneEntryTest && phase !== 'result') {
      router.replace('/(tabs)');
      return;
    }

    if (user?.region && !region && !loading && !hasExitedTest) {
      console.log('Region detected in profile:', user.region);
      startTest(user.region.toUpperCase());
    }
  }, [user, region, loading, hasExitedTest, phase]);

  useEffect(() => {
    const fetchErrorTags = async () => {
      try {
        const res = await apiService.getErrorTags();
        if (res.success && res.data) {
          setErrorTags(res.data);
        }
      } catch (err) {
        console.error('Failed to fetch error tags:', err);
      }
    };
    fetchErrorTags();
  }, []);

  const startRecording = async () => {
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

  const stopRecordingAndAnalyze = async () => {
    if (!recording) return;
    setIsRecording(false);
    setAnalyzing(true);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (!uri) throw new Error('No audio');

      const q = questions[idx];
      const res = await apiService.analyzeEntryTestStep(q.id, uri);
      if (res.success && res.data) {
        const r = res.data;
        setStepResult({
          accuracy: r.accuracy ?? r.score ?? 0,
          rawText: r.transcribedText ?? r.rawText ?? '',
          feedback: r.feedback ?? r.suggestion ?? '',
          errorDetail: r.errorDetail ?? r.suggestion ?? r.feedback ?? '',
          detectedError: r.detectedError ?? '',
          isRegional: !!r.isRegional,
          targetText: q.targetText,
          regionCategory: q.regionCategory || '',
          wordDetails: r.word_details || r.wordDetails || [],
        });
      } else {
        Alert.alert('Lỗi', 'Phân tích thất bại. Thử lại.');
      }
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể phân tích âm thanh.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleNext = () => {
    if (!stepResult) return;
    const newResults = [...stepResults, stepResult];
    if (idx + 1 < questions.length) {
      setStepResults(newResults);
      setStepResult(null);
      setIdx(idx + 1);
    } else {
      finishTest(newResults);
    }
  };

  const finishTest = async (results: any[]) => {
    setAnalyzing(true);
    try {
      const res = await apiService.finishEntryTest(results);
      if (res.success) {
        setFinalData(res.data);
        if (user) {
          await setUser({
            ...user,
            hasDoneEntryTest: true,
          });
        }
        setPhase('result');
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể lưu kết quả.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <DoodleLoading message="Đang tải câu hỏi..." />
    </View>
  );

  // ── REGION SELECTION ──
  if (phase === 'region') return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#g)" /></Svg>
        </View>
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <DoodleIcon name="sparkles" size={14} color="#f59e0b" />
              <Text style={s.headerSub}>CHẨN ĐOÁN NĂNG LỰC</Text>
            </View>
            <Text style={s.headerTitle}>BÀI KIỂM TRA ĐẦU VÀO</Text>
          </View>
          <Pressable onPress={handleLogout} style={s.logoutBtn}>
            <DoodleIcon name="log-out-outline" size={16} color="#EF4444" />
            <Text style={s.logoutBtnText}>Đăng xuất</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          <View style={s.introCard}>
            <View style={s.introIconWrapper}>
              <DoodleIcon name="target" size={32} color="#1f2937" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.introTag}>BÀI KIỂM TRA ĐẦU VÀO</Text>
              <Text style={s.introTitle}>Chào mừng!</Text>
              <Text style={s.introDesc}>Chọn vùng miền bạn muốn chẩn đoán giọng nói để cá nhân hóa lộ trình học tập tối ưu nhất.</Text>
            </View>
          </View>
          {REGIONS.map(r => {
            const isRecommended = r.id === user?.region?.toUpperCase();
            return (
              <View key={r.id} style={[
                s.regionCard,
                isRecommended && {
                  borderColor: r.color,
                  borderWidth: 4,
                  shadowColor: r.color,
                }
              ]}>
                {/* Photo Section */}
                <View style={s.photoSection}>
                  <Image
                    source={r.photo}
                    style={s.photoImage}
                    resizeMode="cover"
                  />
                  {/* Gradient overlay */}
                  <View style={[StyleSheet.absoluteFill, { opacity: 0.6 }]}>
                    <Svg height="100%" width="100%">
                      <Defs>
                        <LinearGradient id={`grad-${r.id}`} x1="0" y1="1" x2="0" y2="0">
                          <Stop offset="0%" stopColor={r.gradient[0]} />
                          <Stop offset="100%" stopColor={r.gradient[1]} />
                        </LinearGradient>
                      </Defs>
                      <Rect width="100%" height="100%" fill={`url(#grad-${r.id})`} />
                    </Svg>
                  </View>

                  {/* Tagline Badge */}
                  <View style={s.taglineBadge}>
                    <Text style={s.taglineText}>{r.tagline.toUpperCase()}</Text>
                  </View>

                  {/* Recommendation Badge */}
                  {isRecommended && (
                    <View style={[s.taglineBadge, { left: undefined, right: 16, backgroundColor: '#EF4444', borderColor: '#EF4444' }]}>
                      <Text style={[s.taglineText, { fontFamily: 'Nunito-Black' }]}>⭐ GỢI Ý CHO BẠN</Text>
                    </View>
                  )}

                  {/* Region Title */}
                  <View style={s.regionTitleContainer}>
                    <Text style={s.regionTitleText}>{r.name.toUpperCase()}</Text>
                  </View>
                </View>

                {/* Card Body */}
                <View style={s.cardBody}>
                  <Text style={s.regionDesc}>{r.desc}</Text>
                  <Pressable
                    onPress={() => startTest(r.id)}
                    style={({ pressed }) => [
                      s.startTestBtn,
                      {
                        backgroundColor: r.color,
                        transform: pressed ? [{ scale: 0.98 }, { translateY: 1 }] : [{ scale: 1 }, { translateY: 0 }],
                        shadowOffset: pressed ? { width: 0, height: 0 } : { width: 2, height: 2 }
                      }
                    ]}
                  >
                    <DoodleIcon name="play" size={12} color="white" style={{ marginRight: 6 }} />
                    <Text style={s.startTestBtnText}>BẮT ĐẦU CHẨN ĐOÁN</Text>
                    <DoodleIcon name="chevron-forward" size={14} color="white" style={{ marginLeft: 6 }} />
                  </Pressable>
                </View>
              </View>
            );
          })}
          <Text style={s.hint}>💡 Bạn có thể thay đổi vùng miền sau trong hồ sơ cá nhân</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );

  // ── RESULT ──
  if (phase === 'result') {
    const score = Math.round(finalData?.overallScore ?? 0);
    const regionMeta = REGIONS.find(r => r.id === (finalData?.detectedRegion || region));
    const getAIEvaluationSummary = () => {
      if (score >= 85) {
        return "Chúc mừng bạn! Khả năng phát âm tiếng Việt của bạn cực kỳ xuất sắc. Các âm tiết chuẩn chỉnh, nhịp điệu tự nhiên và chuẩn mực vùng miền cao. Chúng tôi đề xuất một lộ trình học siêu tốc để củng cố và tối ưu hóa các chi tiết phát âm nâng cao.";
      }
      if (score >= 70) {
        return "Tuyệt vời! Kỹ năng nói của bạn đạt mức Khá tốt. Bạn có nền tảng rất vững chắc, tuy nhiên có phát hiện một số xu hướng ảnh hưởng nhẹ từ phương ngữ. Lộ trình của bạn đã được thiết kế tập trung sửa nhanh các lỗi này để đạt độ chuẩn tối đa.";
      }
      return "Phát âm của bạn ở mức Cơ bản. Một số phụ âm đầu hoặc nguyên âm đang có xu hướng bị ảnh hưởng rõ nét bởi giọng vùng miền. Đừng lo lắng, chúng tôi đã chuẩn bị lộ trình học tập tối ưu, đi sâu khắc phục chi tiết từng âm để giúp bạn tự tin nói chuẩn giọng thương hiệu.";
    };

    const getErrorCounts = () => {
      const counts: Record<string, { code: string; count: number; name: string }> = {};
      stepResults.forEach(res => {
        if (res.isRegional && res.detectedError) {
          let code = res.detectedError.toUpperCase().trim();

          // Localization mapping for system codes
          if (code === 'REGIONAL_ERROR' || code === 'REGIONAL') {
            code = 'VÙNG MIỀN';
          } else if (code === 'PRONUNCIATION_MISMATCH' || code === 'MISMATCH') {
            code = 'LỆCH ÂM';
          }

          const matchingTag = errorTags.find(t =>
            (t.tagCode || '').toUpperCase() === code ||
            (t.name || '').toUpperCase().includes(code)
          );

          let name = matchingTag?.name || `Lỗi phát âm ${code}`;
          if (code === 'VÙNG MIỀN' && !matchingTag) {
            name = 'Lỗi phát âm đặc trưng vùng miền';
          }

          const key = matchingTag?.tagCode || code;
          if (!counts[key]) {
            counts[key] = { code: key, count: 0, name };
          }
          counts[key].count += 1;
        }
      });
      return Object.values(counts).sort((a, b) => b.count - a.count);
    };

    const errorsList = getErrorCounts();

    return (
      <View style={s.container}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
            <View style={[s.resultHeader, { backgroundColor: regionMeta?.color || COLORS.primary }]}>
              <Text style={{ fontSize: 48, marginBottom: 8 }}>🎉</Text>
              <Text style={s.resultTitle}>Kiểm tra đầu vào hoàn tất!</Text>
              <Text style={s.resultSub}>Dưới đây là chẩn đoán giọng nói của bạn</Text>
            </View>

            <View style={s.scoreCard}>
              <View style={s.scoreCircle}>
                <Text style={s.scoreNum}>{score}%</Text>
                <Text style={s.scoreLabel}>CHÍNH XÁC</Text>
              </View>
              <View style={{ flex: 1 }}>
                {regionMeta && (
                  <View style={[s.regionChip, { backgroundColor: regionMeta.color + '20' }]}>
                    <Text style={[s.regionChipText, { color: regionMeta.color }]}>Lộ trình: {regionMeta.name}</Text>
                  </View>
                )}
                <Text style={s.aiMsg}>{getAIEvaluationSummary()}</Text>
              </View>
            </View>

            <View style={s.errorsCard}>
              <Text style={s.errorsTitle}>CHI TIẾT LỖI PHÁT ÂM PHƯƠNG NGỮ</Text>
              {errorsList.length === 0 ? (
                <View style={{ backgroundColor: '#ECFDF5', borderColor: '#10B981', borderWidth: 1.5, borderRadius: 16, padding: 16, alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 13, fontFamily: 'Nunito-Black', color: '#065F46', textTransform: 'uppercase' }}>Tuyệt vời! Không phát hiện lỗi vùng miền</Text>
                  <Text style={{ fontSize: 11, fontFamily: 'Nunito-Bold', color: '#047857', textAlign: 'center', lineHeight: 16 }}>
                    Phát âm của bạn rất chuẩn mực và không bị ảnh hưởng bởi phương ngữ địa phương trong bài kiểm tra vừa rồi.
                  </Text>
                </View>
              ) : (
                errorsList.map((err, i) => (
                  <View key={i} style={s.errorRow}>
                    <View style={s.errorBadge}>
                      <Text style={s.errorBadgeText}>{err.code}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.errorText}>{err.name}</Text>
                      <Text style={{ fontSize: 9, fontFamily: 'Nunito-Bold', color: COLORS.textSecondary, marginTop: 1 }}>Phát hiện qua bài kiểm tra</Text>
                    </View>
                    <View style={s.errorCountBadge}>
                      <Text style={s.errorCountText}>{err.count} lần</Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <Pressable style={[s.startBtn, { backgroundColor: regionMeta?.color || COLORS.primary }]}
              onPress={() => router.replace('/(tabs)' as any)}>
              <Text style={s.startBtnText}>Bắt đầu lộ trình cá nhân hóa</Text>
              <DoodleIcon name="arrow-forward" size={20} color="white" />
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  // ── TEST ──
  const q = questions[idx];
  const progress = ((idx + 1) / questions.length) * 100;
  const accuracy = stepResult ? (stepResult.accuracy <= 1 ? stepResult.accuracy * 100 : stepResult.accuracy) : 0;
  const isGood = accuracy >= 70;

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.testHeader}>
          <Pressable onPress={handleExitTest} style={s.backBtn}>
            <DoodleIcon name="close" size={20} color={COLORS.text} />
          </Pressable>
          <View style={s.progressBar}>
            <View style={[s.progressFill, { width: `${progress}%` as any }]} />
          </View>
          <View style={s.qBadge}>
            <Text style={s.qBadgeText}>{idx + 1}/{questions.length}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
          <View style={s.testCard}>
            <Text style={s.testHint}>Hãy đọc to câu dưới đây:</Text>
            <Text style={s.testTarget}>{q?.targetText}</Text>
          </View>

          {stepResult && (
            <View style={[s.resultBox, { backgroundColor: isGood ? '#ECFDF5' : '#FFF7ED', borderColor: isGood ? '#10B981' : '#F97316' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <DoodleIcon name={isGood ? 'checkmark-circle' : 'alert-circle'} size={20} color={isGood ? '#10B981' : '#F97316'} />
                <Text style={[s.accText, { color: isGood ? '#10B981' : '#F97316' }]}>{Math.round(accuracy)}% chính xác</Text>
              </View>
              {stepResult.rawText ? (
                <Text style={s.rawText}>&quot;{stepResult.rawText}&quot;</Text>
              ) : null}

              {/* Aligned Words highlight */}
              {stepResult.wordDetails && stepResult.wordDetails.length > 0 && (
                <View style={s.wordDetailsWrapper}>
                  {stepResult.wordDetails.map((wordItem: any, wIndex: number) => {
                    const isWrong = wordItem.status === 'wrong';
                    const isNear = wordItem.status === 'near';
                    const wordColor = isWrong ? '#EF4444' : isNear ? '#F59E0B' : '#10B981';
                    return (
                      <Text 
                        key={wIndex} 
                        style={[
                          s.alignedWordText, 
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

              {stepResult.errorDetail || stepResult.feedback ? (
                <View style={s.feedbackBox}>
                  <Text style={s.feedbackLabel}>⭐ NHẬN XÉT TỪ AI</Text>
                  {stepResult.errorDetail && stepResult.feedback && stepResult.errorDetail === stepResult.feedback ? (
                    <Text style={s.feedbackText}>{stepResult.feedback}</Text>
                  ) : (
                    <View style={{ gap: 8 }}>
                      {stepResult.errorDetail ? (
                        <View>
                          <Text style={{ fontSize: 8, fontFamily: 'Nunito-Black', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 2 }}>Chi tiết lỗi:</Text>
                          <Text style={[s.feedbackText, { fontStyle: 'italic', opacity: 0.9 }]}>{stepResult.errorDetail}</Text>
                        </View>
                      ) : null}
                      {stepResult.feedback ? (
                        <View>
                          <Text style={{ fontSize: 8, fontFamily: 'Nunito-Black', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 2 }}>Gợi ý cải thiện:</Text>
                          <Text style={s.feedbackText}>{stepResult.feedback}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          )}

          {analyzing && (
            <View style={s.analyzingBox}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={s.analyzingText}>Đang phân tích giọng nói...</Text>
            </View>
          )}

          {!stepResult && !analyzing && (
            <View style={{ alignItems: 'center', gap: 12 }}>
              <Pressable
                onPress={isRecording ? stopRecordingAndAnalyze : startRecording}
                style={[s.micBtn, { backgroundColor: isRecording ? '#EF4444' : COLORS.primary }]}
              >
                <DoodleIcon name={isRecording ? 'stop' : 'mic'} size={36} color="white" />
              </Pressable>
              <Text style={s.micHint}>{isRecording ? 'Nhấn để dừng và phân tích' : 'Nhấn để bắt đầu ghi âm'}</Text>
            </View>
          )}

          {stepResult && (
            <Pressable onPress={handleNext} style={s.nextBtn}>
              <Text style={s.nextBtnText}>{idx + 1 < questions.length ? 'CÂU TIẾP THEO' : 'XEM KẾT QUẢ'}</Text>
              <DoodleIcon name="arrow-forward" size={20} color="white" />
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
    gap: 12,
    backgroundColor: 'white',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  headerTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 16,
    color: '#1f2937',
    textTransform: 'uppercase',
  },
  headerSub: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: '#f97316',
    letterSpacing: 0.5,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#1f2937',
    marginBottom: 12,
    shadowColor: '#1f2937',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    gap: 16,
  },
  introIconWrapper: {
    width: 64,
    height: 64,
    backgroundColor: '#fffbeb',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#1f2937',
    transform: [{ rotate: '-6deg' }],
  },
  introTag: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: '#49B6E5',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  introTitle: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  introDesc: {
    fontSize: 12,
    fontFamily: 'Nunito-Bold',
    color: '#64748b',
    lineHeight: 18,
  },
  regionCard: {
    backgroundColor: 'white',
    borderRadius: 32,
    borderWidth: 3,
    borderColor: '#1f2937',
    overflow: 'hidden',
    shadowColor: '#1f2937',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: 8,
  },
  photoSection: {
    height: 160,
    width: '100%',
    position: 'relative',
    borderBottomWidth: 3,
    borderColor: '#1f2937',
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  taglineBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: 'rgba(31, 41, 55, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  taglineText: {
    fontSize: 9,
    fontFamily: 'Nunito-Black',
    color: 'white',
    letterSpacing: 1.5,
  },
  regionTitleContainer: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
  },
  regionTitleText: {
    fontSize: 24,
    fontFamily: 'Nunito-Black',
    color: 'white',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0,
  },
  cardBody: {
    padding: 24,
    gap: 16,
  },
  regionDesc: {
    fontSize: 12,
    fontFamily: 'Nunito-Bold',
    color: '#64748b',
    lineHeight: 18,
  },
  startTestBtn: {
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1f2937',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  startTestBtnText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: 'white',
    letterSpacing: 0.5,
  },
  hint: { textAlign: 'center', fontSize: 11, fontFamily: 'Nunito-Bold', color: COLORS.textSecondary, marginTop: 8 },
  testHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.text },
  progressBar: { flex: 1, height: 12, backgroundColor: '#E5E7EB', borderRadius: 6, overflow: 'hidden', borderWidth: 1.5, borderColor: COLORS.text },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 6 },
  qBadge: { backgroundColor: 'white', borderRadius: 12, borderWidth: 2, borderColor: COLORS.text, paddingHorizontal: 10, paddingVertical: 4, shadowColor: COLORS.text, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  qBadgeText: { fontSize: 11, fontFamily: 'Nunito-Black', color: COLORS.text },
  testCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 3, borderColor: COLORS.text, padding: 28, alignItems: 'center', shadowColor: COLORS.text, shadowOffset: { width: 6, height: 6 }, shadowOpacity: 1, shadowRadius: 0 },
  testHint: { fontSize: 11, fontFamily: 'Nunito-Black', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  testTarget: { fontSize: 28, fontFamily: 'Nunito-Black', color: COLORS.text, textAlign: 'center', lineHeight: 38 },
  resultBox: { borderRadius: 20, borderWidth: 3, padding: 16 },
  accText: { fontSize: 14, fontFamily: 'Nunito-Black' },
  rawText: { fontSize: 13, fontFamily: 'Nunito-Bold', fontStyle: 'italic', color: COLORS.text, marginBottom: 8 },
  feedbackBox: { backgroundColor: '#EFF6FF', borderRadius: 14, padding: 12, borderWidth: 1.5, borderColor: COLORS.text },
  feedbackLabel: { fontSize: 9, fontFamily: 'Nunito-Black', color: COLORS.primary, marginBottom: 4 },
  feedbackText: { fontSize: 12, fontFamily: 'Nunito-Bold', color: '#1D4ED8', lineHeight: 18 },
  analyzingBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 },
  analyzingText: { fontSize: 13, fontFamily: 'Nunito-Black', color: COLORS.textSecondary },
  micBtn: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'white', shadowColor: COLORS.text, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 6 },
  micHint: { fontSize: 12, fontFamily: 'Nunito-Bold', color: COLORS.textSecondary },
  nextBtn: { backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 18, borderWidth: 3, borderColor: COLORS.text, shadowColor: COLORS.text, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  nextBtnText: { fontSize: 16, fontFamily: 'Nunito-Black', color: 'white' },
  resultHeader: { borderRadius: 24, padding: 28, alignItems: 'center', borderWidth: 3, borderColor: COLORS.text, shadowColor: COLORS.text, shadowOffset: { width: 6, height: 6 }, shadowOpacity: 1, shadowRadius: 0 },
  resultTitle: { fontSize: 24, fontFamily: 'Nunito-Black', color: 'white', textAlign: 'center' },
  resultSub: { fontSize: 12, fontFamily: 'Nunito-Bold', color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 4 },
  scoreCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 3, borderColor: COLORS.text, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16, shadowColor: COLORS.text, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  scoreCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#F0F9FF', borderWidth: 3, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  scoreNum: { fontSize: 26, fontFamily: 'Nunito-Black', color: COLORS.text },
  scoreLabel: { fontSize: 7, fontFamily: 'Nunito-Black', color: COLORS.textSecondary },
  regionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 },
  regionChipText: { fontSize: 12, fontFamily: 'Nunito-Black' },
  aiMsg: { fontSize: 12, fontFamily: 'Nunito-Bold', color: COLORS.textSecondary, lineHeight: 18 },
  errorsCard: { backgroundColor: 'white', borderRadius: 20, borderWidth: 3, borderColor: COLORS.text, padding: 16, shadowColor: COLORS.text, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, gap: 10 },
  errorsTitle: { fontSize: 10, fontFamily: 'Nunito-Black', color: COLORS.textSecondary, letterSpacing: 1 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF7ED', borderRadius: 12, padding: 10, borderWidth: 1.5, borderColor: '#FED7AA' },
  errorBadge: { backgroundColor: '#F97316', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  errorBadgeText: { fontSize: 9, fontFamily: 'Nunito-Black', color: 'white' },
  errorText: { fontSize: 12, fontFamily: 'Nunito-Bold', color: COLORS.text },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18, borderRadius: 20, borderWidth: 3, borderColor: COLORS.text, shadowColor: COLORS.text, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  startBtnText: { fontSize: 16, fontFamily: 'Nunito-Black', color: 'white' },
  wordDetailsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
    paddingHorizontal: 4,
  },
  alignedWordText: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    fontStyle: 'italic',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  logoutBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#EF4444',
  },
  errorCountBadge: {
    backgroundColor: '#F97316',
    borderWidth: 2,
    borderColor: '#1f2937',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    shadowColor: '#1f2937',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  errorCountText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: 'white',
    fontStyle: 'italic',
  },

});
