import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import GameRulesModal from '@/components/game/GameRulesModal';

interface Challenge {
  id: string;
  pairType: string;
  sentence: string;
  options: string[];
  correctIndex: number;
  context?: string;
  explanation?: string;
}

const GAME_RULES_CONFIG = {
  title: 'Hoàn thành câu',
  icon: 'sparkles-outline',
  iconColor: '#f59e0b',
  description: 'Điền từ đúng vào chỗ trống dựa trên ngữ cảnh',
  rules: [
    'Mỗi câu có 1 chỗ trống (___) cần điền từ đúng',
    'Bạn có 20 giây cho mỗi câu hỏi',
    'Chọn 1 trong các đáp án để hoàn thành câu',
    'Trả lời đúng liên tiếp để tạo combo bonus!',
  ],
  scoring: [
    'Trả lời đúng: +10 điểm',
    'Combo x2: +5 bonus, Combo x3+: +10 bonus',
    'Trả lời trong 10s đầu: +5 bonus tốc độ',
  ],
  tips: [
    'Đọc cả câu để hiểu ngữ cảnh trước khi chọn',
    'Chú ý âm đầu của từ cần điền',
  ],
};

export default function SentenceCompletionScreen() {
  const router = useRouter();
  const { pair } = useLocalSearchParams<{ pair: string }>();
  const pairType = pair || 'N_L';

  const [loading, setLoading] = useState(true);
  const [showRules, setShowRules] = useState(true);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);

  const timerRef = useRef<any>(null);

  const fetchChallenges = async () => {
    try {
      const res = await apiService.getMinigameSentenceCompletions(pairType);
      if (res.success && res.data) {
        const mapped = res.data.map((item: any) => ({
          id: item.id,
          pairType: item.pairType,
          ...(item.questionData || {})
        }));
        setChallenges(mapped);
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể tải câu hỏi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, [pairType]);

  const startTimer = () => {
    setTimeLeft(20);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const handleTimeUp = () => {
    if (showResult) return;
    setShowResult(true);
    setSelected(-1);
    setCombo(0);
  };

  useEffect(() => {
    if (challenges.length > 0 && !showResult && !gameOver && !showRules) {
      startTimer();
    }
    return () => stopTimer();
  }, [idx, challenges.length, showResult, gameOver, showRules]);

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

  const current = challenges[idx];

  const selectAnswer = (optIdx: number) => {
    if (showResult) return;
    stopTimer();
    setSelected(optIdx);
    setShowResult(true);
    if (optIdx === current.correctIndex) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      let points = 10;
      if (timeLeft >= 10) points += 5;
      if (newCombo >= 3) points += 10;
      else if (newCombo >= 2) points += 5;
      setScore(s => s + points);
    } else {
      setCombo(0);
    }
  };

  const nextQuestion = () => {
    if (idx + 1 >= challenges.length) {
      setGameOver(true);
    } else {
      setIdx(idx + 1);
      setSelected(null);
      setShowResult(false);
    }
  };

  const handleRestart = () => {
    stopTimer();
    setIdx(0);
    setSelected(null);
    setShowResult(false);
    setScore(0);
    setCombo(0);
    setGameOver(false);
    setShowRules(true);
  };

  if (showRules) return (
    <View style={s.container}>
      <GameRulesModal
        visible={showRules}
        config={GAME_RULES_CONFIG}
        onStart={() => setShowRules(false)}
        onClose={() => router.back()}
      />
    </View>
  );

  if (gameOver) return (
    <View style={s.container}>
      <SafeAreaView style={s.center}>
        <View style={s.resultCard}>
          <Text style={{ fontSize: 64, marginBottom: 16 }}>🏆</Text>
          <Text style={s.resultTitle}>HOÀN THÀNH!</Text>
          <Text style={s.resultSub}>Cặp âm: {pairType}</Text>
          <View style={s.scoreBox}>
            <Text style={s.scoreNum}>{score}</Text>
            <Text style={s.scoreLabel}>TỔNG ĐIỂM</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable style={[s.actionBtn, { backgroundColor: COLORS.primary }]} onPress={handleRestart}>
              <Text style={s.actionBtnText}>CHƠI LẠI</Text>
            </Pressable>
            <Pressable style={[s.actionBtn, { backgroundColor: 'white', borderColor: COLORS.border, borderWidth: 2 }]} onPress={() => router.back()}>
              <Text style={[s.actionBtnText, { color: COLORS.text }]}>QUAY LẠI LOBBY</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );

  if (!current) return (
    <View style={s.container}>
      <SafeAreaView style={s.center}><Text>Không có câu hỏi.</Text></SafeAreaView>
    </View>
  );

  const sentenceParts = current.sentence.split('___');

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#g)" /></Svg>
        </View>

        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="close" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <View style={s.timerBg}>
              <View style={[s.timerFill, { width: `${(timeLeft / 20) * 100}%` as any, backgroundColor: timeLeft <= 5 ? '#ef4444' : '#f59e0b' }]} />
            </View>
          </View>
          <View style={s.scoreBadge}>
            <Text style={s.scoreText}>⭐ {score}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
          <View style={s.progressRow}>
            <Text style={s.progressText}>Câu hỏi {idx + 1}/{challenges.length}</Text>
            {combo >= 2 && <View style={s.comboBadge}><Text style={s.comboText}>🔥 Combo x{combo}</Text></View>}
          </View>

          {/* Context Banner */}
          {current.context && (
            <View style={s.contextCard}>
              <DoodleIcon name="information-circle" size={16} color="#d97706" />
              <Text style={s.contextText}>{current.context}</Text>
            </View>
          )}

          {/* Sentence Blank Card */}
          <View style={s.sentenceCard}>
            <Text style={s.sentenceText}>
              {sentenceParts[0]}
              <Text style={s.blankStyle}>
                {showResult ? ` ${current.options[current.correctIndex]} ` : ' ___ '}
              </Text>
              {sentenceParts[1]}
            </Text>
          </View>

          {/* Options Grid */}
          <View style={s.optionsGrid}>
            {current.options.map((opt, i) => {
              const isCorrect = i === current.correctIndex;
              const isSelected = i === selected;
              return (
                <Pressable key={i} onPress={() => selectAnswer(i)} disabled={showResult}
                  style={[
                    s.optionBtn,
                    showResult && isCorrect && { borderColor: '#10b981', backgroundColor: '#ecfdf5' },
                    showResult && isSelected && !isCorrect && { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
                  ]}>
                  <Text style={[s.optionText, showResult && isCorrect && { color: '#059669' }]}>{opt}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Explanation */}
          {showResult && current.explanation && (
            <View style={s.explainCard}>
              <Text style={s.explainText}>{current.explanation}</Text>
            </View>
          )}

          {/* Next Button */}
          {showResult && (
            <Pressable onPress={nextQuestion} style={s.nextBtn}>
              <Text style={s.nextBtnText}>{idx + 1 < challenges.length ? 'CÂU TIẾP THEO' : 'XEM KẾT QUẢ'}</Text>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border },
  timerBg: { flex: 1, height: 10, backgroundColor: '#e2e8f0', borderRadius: 5, overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 5 },
  scoreBadge: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  scoreText: { fontWeight: '900', fontSize: 13 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  progressText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  comboBadge: { backgroundColor: '#f97316', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  comboText: { fontSize: 10, fontWeight: '900', color: 'white' },
  contextCard: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fffbeb', borderRadius: 12, borderWidth: 1.5, borderColor: '#fef3c7', padding: 10 },
  contextText: { fontSize: 11, fontWeight: '700', color: '#d97706', flex: 1 },
  sentenceCard: { backgroundColor: 'white', borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 24, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  sentenceText: { fontSize: 18, fontWeight: '900', color: COLORS.text, lineHeight: 28, textAlign: 'center' },
  blankStyle: { color: COLORS.primary, textDecorationLine: 'underline' },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  optionBtn: { width: '48%', backgroundColor: 'white', borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, padding: 14, alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  optionText: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  explainCard: { backgroundColor: '#f0f9ff', borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.primary, padding: 12 },
  explainText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, lineHeight: 18 },
  nextBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  nextBtnText: { fontSize: 14, fontWeight: '900', color: 'white' },
  resultCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 24, width: '100%', alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  resultTitle: { fontSize: 24, fontWeight: '900', color: COLORS.text, marginBottom: 4 },
  resultSub: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 20 },
  scoreBox: { backgroundColor: '#f0f9ff', borderRadius: 16, borderWidth: 2, borderColor: COLORS.primary, padding: 16, width: '100%', alignItems: 'center', marginBottom: 20 },
  scoreNum: { fontSize: 40, fontWeight: '900', color: COLORS.primary },
  scoreLabel: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontSize: 12, fontWeight: '900', color: 'white' },
});
