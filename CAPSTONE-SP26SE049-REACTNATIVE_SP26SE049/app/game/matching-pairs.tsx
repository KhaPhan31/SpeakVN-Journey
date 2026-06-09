import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet, View, Text, Pressable, Alert, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import GameRulesModal from '@/components/game/GameRulesModal';

interface Card {
  id: number;
  word: string;
  pairId: number;
  flipped: boolean;
  matched: boolean;
}

const MOCK_PAIRS: Record<string, { word1: string; word2: string }[]> = {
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

const GAME_RULES_CONFIG = {
  title: 'Nối cặp âm',
  icon: 'grid-outline',
  iconColor: '#3b82f6',
  description: 'Tìm và ghép các cặp từ giống hoặc gần âm với nhau',
  rules: [
    'Nhấp vào một thẻ để lật từ lên',
    'Tìm từ tương ứng trong cặp âm để ghép chúng',
    'Nếu ghép sai, cả hai thẻ sẽ lật úp lại',
    'Hoàn thành trò chơi trước khi hết 60 giây!',
  ],
  scoring: [
    'Mỗi cặp ghép đúng: +10 điểm',
    'Combo x2 liên tục: +5 bonus, Combo x3+: +10 bonus',
    'Hoàn thành với >30 giây còn lại: +20 điểm tốc độ',
  ],
  tips: [
    'Hãy cố gắng nhớ vị trí các từ đã lật',
    'Phát âm to từ đó để dễ tìm cặp tương ứng',
  ],
};

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function MatchingPairsScreen() {
  const router = useRouter();
  const { pair } = useLocalSearchParams<{ pair: string }>();
  const pairType = pair || 'N_L';

  const [loading, setLoading] = useState(true);
  const [showRules, setShowRules] = useState(true);
  const [apiPairs, setApiPairs] = useState<{ word1: string; word2: string }[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);

  const timerRef = useRef<any>(null);
  const lockRef = useRef(false);

  const fetchPairs = async () => {
    setLoading(true);
    try {
      const res = await apiService.getMinigameMatchingPairs(pairType);
      if (res.success && res.data) {
        const mapped = res.data.map((item: any) => ({
          word1: item.questionData?.word1 || item.word1 || '',
          word2: item.questionData?.word2 || item.word2 || '',
        })).filter((p: any) => p.word1 && p.word2);
        setApiPairs(mapped.length > 0 ? mapped : MOCK_PAIRS[pairType] || MOCK_PAIRS.N_L);
      } else {
        setApiPairs(MOCK_PAIRS[pairType] || MOCK_PAIRS.N_L);
      }
    } catch {
      setApiPairs(MOCK_PAIRS[pairType] || MOCK_PAIRS.N_L);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPairs();
  }, [pairType]);

  const initGame = useCallback(() => {
    const list: Card[] = [];
    apiPairs.forEach((p, idx) => {
      list.push({ id: idx * 2, word: p.word1, pairId: idx, flipped: false, matched: false });
      list.push({ id: idx * 2 + 1, word: p.word2, pairId: idx, flipped: false, matched: false });
    });
    setCards(shuffleArray(list));
    setFlippedIds([]);
    setMatchedPairs(0);
    setScore(0);
    setCombo(0);
    setTimeLeft(60);
    setGameOver(false);
    setWon(false);
    lockRef.current = false;
  }, [apiPairs]);

  useEffect(() => {
    if (apiPairs.length > 0) {
      initGame();
    }
  }, [apiPairs, initGame]);

  useEffect(() => {
    if (!gameOver && !showRules) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setGameOver(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameOver, showRules]);

  const handleCardClick = (id: number) => {
    if (lockRef.current || gameOver || showRules) return;
    const card = cards.find(c => c.id === id);
    if (!card || card.flipped || card.matched) return;

    const newFlipped = [...flippedIds, id];
    setFlippedIds(newFlipped);
    setCards(prev => prev.map(c => c.id === id ? { ...c, flipped: true } : c));

    if (newFlipped.length === 2) {
      lockRef.current = true;
      const [first, second] = newFlipped.map(fId => cards.find(c => c.id === fId)!);

      setTimeout(() => {
        if (first.pairId === second.pairId) {
          setCards(prev => prev.map(c => c.pairId === first.pairId ? { ...c, matched: true } : c));
          const newCombo = combo + 1;
          setCombo(newCombo);
          let points = 10;
          if (newCombo >= 3) points += 10;
          else if (newCombo >= 2) points += 5;
          setScore(prev => prev + points);
          setMatchedPairs(prev => {
            const next = prev + 1;
            if (next >= apiPairs.length) {
              clearInterval(timerRef.current);
              setWon(true);
              setGameOver(true);
              if (timeLeft > 30) setScore(s => s + 20);
            }
            return next;
          });
        } else {
          setCombo(0);
          setCards(prev => prev.map(c => newFlipped.includes(c.id) ? { ...c, flipped: false } : c));
        }
        setFlippedIds([]);
        lockRef.current = false;
      }, 800);
    }
  };

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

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
          <Text style={{ fontSize: 64, marginBottom: 16 }}>{won ? '🎉' : '⏰'}</Text>
          <Text style={s.resultTitle}>{won ? 'CHIẾN THẮNG!' : 'HẾT GIỜ!'}</Text>
          <Text style={s.resultSub}>{won ? `Hoàn thành trong ${60 - timeLeft}s` : `Tìm được ${matchedPairs}/${apiPairs.length} cặp`}</Text>
          <View style={s.scoreBox}>
            <Text style={s.scoreNum}>{score}</Text>
            <Text style={s.scoreLabel}>TỔNG ĐIỂM</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable style={[s.actionBtn, { backgroundColor: COLORS.primary }]} onPress={() => { setShowRules(true); initGame(); }}>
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
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={s.headerTitle}>Nối cặp âm</Text>
            <Text style={s.headerSub}>{pairType}</Text>
          </View>
          <View style={s.timerBadge}>
            <Text style={[s.timerText, timeLeft <= 10 && { color: '#ef4444' }]}>⏰ {timeLeft}s</Text>
          </View>
        </View>

        <View style={s.gameInfo}>
          <Text style={s.scoreText}>Điểm: {score}</Text>
          {combo >= 2 && <Text style={s.comboText}>🔥 Combo x{combo}!</Text>}
        </View>

        <View style={s.gridContainer}>
          <View style={s.grid}>
            {cards.map(card => {
              const showWord = card.flipped || card.matched;
              return (
                <Pressable
                  key={card.id}
                  onPress={() => handleCardClick(card.id)}
                  style={[
                    s.card,
                    showWord && { backgroundColor: 'white' },
                    card.matched && { borderColor: '#10b981', backgroundColor: '#ecfdf5' },
                  ]}>
                  {showWord ? (
                    <Text style={[s.cardWord, card.matched && { color: '#10b981' }]}>{card.word}</Text>
                  ) : (
                    <Text style={s.cardBack}>?</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={s.footerProgress}>
          <Text style={s.progressText}>Tìm thấy {matchedPairs}/{apiPairs.length} cặp</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border },
  headerTitle: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  timerBadge: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  timerText: { fontSize: 12, fontWeight: '900', color: COLORS.text },
  gameInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10 },
  scoreText: { fontSize: 14, fontWeight: '900', color: COLORS.primary },
  comboText: { fontSize: 12, fontWeight: '900', color: '#f97316' },
  gridContainer: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  card: { width: '28%', aspectRatio: 1, borderRadius: 16, borderWidth: 2.5, borderColor: COLORS.border, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  cardBack: { fontSize: 24, fontWeight: '900', color: 'white' },
  cardWord: { fontSize: 14, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  footerProgress: { padding: 16, alignItems: 'center' },
  progressText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  resultCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 24, width: '100%', alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  resultTitle: { fontSize: 24, fontWeight: '900', color: COLORS.text, marginBottom: 4 },
  resultSub: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 20 },
  scoreBox: { backgroundColor: '#f0f9ff', borderRadius: 16, borderWidth: 2, borderColor: COLORS.primary, padding: 16, width: '100%', alignItems: 'center', marginBottom: 20 },
  scoreNum: { fontSize: 40, fontWeight: '900', color: COLORS.primary },
  scoreLabel: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontSize: 12, fontWeight: '900', color: 'white' },
});
