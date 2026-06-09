import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable, Alert, ActivityIndicator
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
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  type?: string;
  targetWord?: string;
  scrambledLetters?: string[];
  hint?: string;
}

const GAME_RULES_CONFIG = {
  title: 'Thử thách từ vựng',
  icon: 'flame-outline',
  iconColor: '#ef4444',
  description: 'Thử thách đa dạng với câu hỏi trắc nghiệm hoặc sắp xếp ký tự',
  rules: [
    'Trò chơi có hai dạng: Trắc nghiệm (MULTIPLE) và Sắp xếp từ (ARRANGE)',
    'Mỗi câu hỏi trắc nghiệm: Chọn đáp án đúng trong 15 giây',
    'Mỗi câu sắp xếp: Chọn các chữ cái để xếp thành từ đúng trong 15 giây',
    'Trả lời đúng liên tiếp để nhân combo nhân điểm!',
  ],
  scoring: [
    'Câu trả lời đúng: +10 điểm',
    'Combo x2 liên tục: Điểm nhận được nhân 1.5x',
    'Combo x3+ liên tục: Điểm nhận được nhân 2x',
  ],
  tips: [
    'Quan sát kỹ cách viết của các từ gần âm để tránh nhầm lẫn',
    'Đọc kỹ giải nghĩa của từ ở dạng sắp xếp',
  ],
};

export default function WordChallengeScreen() {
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
  const [timeLeft, setTimeLeft] = useState(15);

  // Arrange mode
  const [arranged, setArranged] = useState<string[]>([]);
  const [remaining, setRemaining] = useState<string[]>([]);
  const [arrangeChecked, setArrangeChecked] = useState(false);
  const [arrangeCorrect, setArrangeCorrect] = useState(false);

  const timerRef = useRef<any>(null);

  const fetchChallenges = async () => {
    try {
      const res = await apiService.getMinigameWordChallenges(pairType);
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
    setTimeLeft(15);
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
    if (showResult || arrangeChecked) return;
    const current = challenges[idx];
    if (current?.type === 'ARRANGE') {
      setArrangeChecked(true);
      setArrangeCorrect(false);
      setCombo(0);
    } else {
      setShowResult(true);
      setSelected(-1);
      setCombo(0);
    }
  };

  useEffect(() => {
    if (challenges.length > 0 && !showResult && !arrangeChecked && !gameOver && !showRules) {
      startTimer();
    }
    return () => stopTimer();
  }, [idx, challenges.length, showResult, arrangeChecked, gameOver, showRules]);

  useEffect(() => {
    const current = challenges[idx];
    if (current?.type === 'ARRANGE' && current.scrambledLetters) {
      setRemaining([...current.scrambledLetters]);
      setArranged([]);
      setArrangeChecked(false);
      setArrangeCorrect(false);
    }
  }, [idx, challenges]);

  const handleRestart = () => {
    stopTimer();
    setIdx(0);
    setSelected(null);
    setShowResult(false);
    setArranged([]);
    setRemaining([]);
    setArrangeChecked(false);
    setArrangeCorrect(false);
    setScore(0);
    setCombo(0);
    setGameOver(false);
    setShowRules(true);
  };

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

  const current = challenges[idx];
  const isArrange = current?.type === 'ARRANGE';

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
      if (newCombo >= 2) points = Math.floor(points * 1.5);
      setScore(s => s + points);
    } else {
      setCombo(0);
    }
  };

  const handleArrangeLetter = (letter: string, rIdx: number) => {
    if (arrangeChecked) return;
    setArranged(prev => [...prev, letter]);
    setRemaining(prev => prev.filter((_, i) => i !== rIdx));
  };

  const handleRemoveArranged = (aIdx: number) => {
    if (arrangeChecked) return;
    const letter = arranged[aIdx];
    setRemaining(prev => [...prev, letter]);
    setArranged(prev => prev.filter((_, i) => i !== aIdx));
  };

  const checkArrange = () => {
    stopTimer();
    const userWord = arranged.join('');
    const target = current.targetWord?.replace(/\s/g, '') || '';
    const correct = userWord === target;
    setArrangeCorrect(correct);
    setArrangeChecked(true);
    if (correct) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      let points = 10;
      if (timeLeft >= 10) points += 5;
      if (newCombo >= 2) points = Math.floor(points * 1.5);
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
      setArranged([]);
      setArrangeChecked(false);
      setArrangeCorrect(false);
    }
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

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="close" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <View style={s.timerBg}>
              <View style={[s.timerFill, { width: `${(timeLeft / 15) * 100}%` as any, backgroundColor: timeLeft <= 5 ? '#ef4444' : '#10b981' }]} />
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

          {/* Question / Prompt */}
          <View style={s.questionCard}>
            {isArrange ? (
              <View>
                <Text style={s.arrangeTitle}>Xếp các chữ cái dưới đây:</Text>
                {current.hint && <Text style={s.arrangeHint}>Gợi ý: {current.hint}</Text>}
              </View>
            ) : (
              <Text style={s.questionText}>{current.prompt}</Text>
            )}
          </View>

          {/* Answer Area */}
          {!isArrange ? (
            <View style={{ gap: 10 }}>
              {current.options?.map((opt, i) => {
                const isCorrect = i === current.correctIndex;
                const isSelected = i === selected;
                return (
                  <Pressable key={i} onPress={() => selectAnswer(i)} disabled={showResult}
                    style={[
                      s.optionCard,
                      showResult && isCorrect && { borderColor: '#10b981', backgroundColor: '#ecfdf5' },
                      showResult && isSelected && !isCorrect && { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
                    ]}>
                    <View style={[s.optionNum, showResult && isCorrect && { backgroundColor: '#10b981', borderColor: '#10b981' }]}>
                      <Text style={[s.optionNumText, showResult && isCorrect && { color: 'white' }]}>{String.fromCharCode(65 + i)}</Text>
                    </View>
                    <Text style={s.optionText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {/* Arranged field */}
              <View style={s.arrangeArea}>
                {arranged.length === 0 && <Text style={s.emptyArrangeText}>Nhấn chữ cái phía dưới để ghép...</Text>}
                {arranged.map((char, i) => (
                  <Pressable key={i} onPress={() => handleRemoveArranged(i)} style={s.letterBox}>
                    <Text style={s.letterText}>{char}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Remaining field */}
              <View style={s.remainingArea}>
                {remaining.map((char, i) => (
                  <Pressable key={i} onPress={() => handleArrangeLetter(char, i)} style={[s.letterBox, { backgroundColor: '#e2e8f0' }]}>
                    <Text style={s.letterText}>{char}</Text>
                  </Pressable>
                ))}
              </View>

              {!arrangeChecked && arranged.length > 0 && (
                <Pressable onPress={checkArrange} style={s.checkBtn}>
                  <Text style={s.checkBtnText}>KIỂM TRA</Text>
                </Pressable>
              )}

              {arrangeChecked && (
                <View style={[s.resultBanner, { backgroundColor: arrangeCorrect ? '#ecfdf5' : '#fef2f2', borderColor: arrangeCorrect ? '#10b981' : '#ef4444' }]}>
                  <Text style={[s.resultBannerText, { color: arrangeCorrect ? '#10b981' : '#ef4444' }]}>
                    {arrangeCorrect ? 'Chính xác!' : `Sai rồi! Đáp án: ${current.targetWord}`}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Next Button */}
          {(showResult || arrangeChecked) && (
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
  questionCard: { backgroundColor: 'white', borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 20, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  questionText: { fontSize: 18, fontWeight: '900', color: COLORS.text, lineHeight: 24, textAlign: 'center' },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'white', borderRadius: 14, borderWidth: 2, borderColor: COLORS.border, padding: 12 },
  optionNum: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  optionNumText: { fontSize: 12, fontWeight: '900' },
  optionText: { fontSize: 14, fontWeight: '800', color: COLORS.text, flex: 1 },
  nextBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', marginTop: 10, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  nextBtnText: { fontSize: 14, fontWeight: '900', color: 'white' },
  resultCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 24, width: '100%', alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  resultTitle: { fontSize: 24, fontWeight: '900', color: COLORS.text, marginBottom: 4 },
  resultSub: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 20 },
  scoreBox: { backgroundColor: '#f0f9ff', borderRadius: 16, borderWidth: 2, borderColor: COLORS.primary, padding: 16, width: '100%', alignItems: 'center', marginBottom: 20 },
  scoreNum: { fontSize: 40, fontWeight: '900', color: COLORS.primary },
  scoreLabel: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary },
  arrangeTitle: { fontSize: 14, fontWeight: '900', color: COLORS.textSecondary, marginBottom: 4 },
  arrangeHint: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  arrangeArea: { minHeight: 60, backgroundColor: '#f8fafc', borderStyle: 'dashed', borderWidth: 2, borderColor: '#cbd5e1', borderRadius: 16, padding: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  emptyArrangeText: { fontSize: 12, fontWeight: '700', color: '#94a3b8', width: '100%', textAlign: 'center' },
  remainingArea: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  letterBox: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: COLORS.border, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 1.5, height: 1.5 }, shadowOpacity: 1, shadowRadius: 0 },
  letterText: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  checkBtn: { backgroundColor: '#38bdf8', paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  checkBtnText: { fontSize: 12, fontWeight: '900', color: 'white' },
  resultBanner: { borderRadius: 12, borderWidth: 1.5, padding: 12, alignItems: 'center' },
  resultBannerText: { fontSize: 13, fontWeight: '900' },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontSize: 12, fontWeight: '900', color: 'white' },
});
