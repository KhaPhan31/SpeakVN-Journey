import React, { useState, useEffect, useCallback } from 'react';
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

interface WordData {
  word: string;
  hint: string;
  category: string;
}

const MOCK_WORDS: Record<string, WordData[]> = {
  N_L: [
    { word: 'nắng', hint: 'Ánh mặt trời chiếu xuống', category: 'Thời tiết' },
    { word: 'lạnh', hint: 'Cảm giác khi mùa đông đến', category: 'Thời tiết' },
    { word: 'nước', hint: 'Chất lỏng uống hàng ngày', category: 'Tự nhiên' },
    { word: 'lửa', hint: 'Cháy sáng, tỏa nhiệt', category: 'Tự nhiên' },
    { word: 'nồi', hint: 'Dụng cụ nấu ăn', category: 'Nhà bếp' },
    { word: 'lưỡi', hint: 'Bộ phận trong miệng giúp nếm', category: 'Cơ thể' },
    { word: 'nấm', hint: 'Mọc ở nơi ẩm ướt, có thể ăn được', category: 'Thực phẩm' },
    { word: 'lồng', hint: 'Dùng để nhốt chim', category: 'Đồ vật' },
  ],
  S_X: [
    { word: 'sáng', hint: 'Buổi đầu tiên trong ngày', category: 'Thời gian' },
    { word: 'xanh', hint: 'Màu của lá cây', category: 'Màu sắc' },
    { word: 'sông', hint: 'Dòng nước chảy dài', category: 'Tự nhiên' },
    { word: 'xuân', hint: 'Mùa đầu tiên trong năm', category: 'Thời gian' },
    { word: 'sách', hint: 'Đọc để học kiến thức', category: 'Đồ vật' },
    { word: 'xóm', hint: 'Khu dân cư nhỏ', category: 'Địa điểm' },
    { word: 'sợi', hint: 'Dùng để dệt vải', category: 'Đồ vật' },
    { word: 'xương', hint: 'Bộ khung bên trong cơ thể', category: 'Cơ thể' },
  ],
  D_GI_R: [
    { word: 'dừa', hint: 'Cây nhiệt đới, quả có nước ngọt', category: 'Thực vật' },
    { word: 'gió', hint: 'Không khí chuyển động', category: 'Tự nhiên' },
    { word: 'rừng', hint: 'Nơi có nhiều cây cối', category: 'Tự nhiên' },
    { word: 'dạy', hint: 'Giáo viên làm việc này', category: 'Hành động' },
    { word: 'giày', hint: 'Đi ở chân khi ra ngoài', category: 'Đồ vật' },
    { word: 'rắn', hint: 'Loài bò sát không chân', category: 'Động vật' },
    { word: 'dầu', hint: 'Chất lỏng dùng để chiên', category: 'Nhà bếp' },
    { word: 'giấc', hint: '... mơ — khi ngủ', category: 'Sinh hoạt' },
  ],
  TR_CH: [
    { word: 'trăng', hint: 'Sáng trên bầu trời đêm', category: 'Tự nhiên' },
    { word: 'chim', hint: 'Loài có cánh, biết bay', category: 'Động vật' },
    { word: 'trường', hint: 'Nơi học sinh đến học', category: 'Địa điểm' },
    { word: 'chợ', hint: 'Nơi mua bán hàng hóa', category: 'Địa điểm' },
    { word: 'trẻ', hint: 'Người còn nhỏ tuổi', category: 'Con người' },
    { word: 'chạy', hint: 'Di chuyển nhanh bằng chân', category: 'Hành động' },
    { word: 'trái', hint: 'Quả cây, hoặc hướng ngược phải', category: 'Tự nhiên' },
    { word: 'cháo', hint: 'Món ăn nấu từ gạo loãng', category: 'Thực phẩm' },
  ],
};

const GAME_RULES_CONFIG = {
  title: 'Đoán từ',
  icon: 'help-circle-outline',
  iconColor: '#ec4899',
  description: 'Đoán từ chính xác bằng cách điền các chữ cái',
  rules: [
    'Một từ tiếng Việt được ẩn dưới dạng các ô trống',
    'Chọn chữ cái từ bàn phím để đoán chữ',
    'Đoán sai sẽ mất 1 mạng (tối đa 5 mạng)',
    'Nhấn nút Gợi ý để mở ngẫu nhiên 1 chữ cái (tốn 1 mạng)',
  ],
  scoring: [
    'Đoán đúng từ: +10 điểm',
    'Đoán từ không dùng gợi ý: +3 bonus',
    'Mỗi mạng còn lại sau khi hoàn thành tất cả từ: +5 điểm',
  ],
  tips: [
    'Hãy đoán các nguyên âm trước (a, e, i, o, u...)',
    'Dựa vào gợi ý nghĩa của từ và độ dài từ để đoán',
  ],
};

const VIETNAMESE_CHARS = [
  'a', 'ă', 'â', 'b', 'c', 'd', 'đ', 'e', 'ê', 'g', 'h', 'i',
  'k', 'l', 'm', 'n', 'o', 'ô', 'ơ', 'p', 'q', 'r', 's', 't',
  'u', 'ư', 'v', 'x', 'y'
];

function normalizeChar(char: string): string {
  return char.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('đ', 'd').replace('Đ', 'D');
}

export default function WordGuessScreen() {
  const router = useRouter();
  const { pair } = useLocalSearchParams<{ pair: string }>();
  const pairType = pair || 'N_L';

  const [loading, setLoading] = useState(true);
  const [showRules, setShowRules] = useState(true);
  const [apiWords, setApiWords] = useState<WordData[]>([]);
  const [words, setWords] = useState<WordData[]>([]);
  const [idx, setIdx] = useState(0);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [lives, setLives] = useState(5);
  const [score, setScore] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [wordCompleted, setWordCompleted] = useState(false);
  const [wordFailed, setWordFailed] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const currentWord = words[idx];

  const fetchWords = async () => {
    setLoading(true);
    try {
      const res = await apiService.getMinigameWordGuess(pairType);
      if (res.success && res.data) {
        const mapped = res.data.map((item: any) => ({
          word: item.questionData?.word || item.word || '',
          hint: item.questionData?.hint || item.hint || '',
          category: item.questionData?.category || item.category || 'Mặc định',
        })).filter((w: any) => w.word);
        setApiWords(mapped.length > 0 ? mapped : MOCK_WORDS[pairType] || MOCK_WORDS.N_L);
      } else {
        setApiWords(MOCK_WORDS[pairType] || MOCK_WORDS.N_L);
      }
    } catch {
      setApiWords(MOCK_WORDS[pairType] || MOCK_WORDS.N_L);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWords();
  }, [pairType]);

  const initGame = useCallback(() => {
    if (apiWords.length === 0) return;
    const shuffled = [...apiWords].sort(() => Math.random() - 0.5);
    setWords(shuffled);
    setIdx(0);
    setGuessed(new Set());
    setLives(5);
    setScore(0);
    setUsedHint(false);
    setWordCompleted(false);
    setWordFailed(false);
    setGameOver(false);
  }, [apiWords]);

  useEffect(() => {
    if (apiWords.length > 0) {
      initGame();
    }
  }, [apiWords, initGame]);

  const isCharRevealed = (char: string): boolean => {
    if (char === ' ') return true;
    const norm = normalizeChar(char);
    for (const g of guessed) {
      if (normalizeChar(g) === norm) return true;
    }
    return false;
  };

  const checkWordCompleted = (word: string, guessedSet: Set<string>): boolean => {
    return [...word].every(c => {
      if (c === ' ') return true;
      const norm = normalizeChar(c);
      for (const g of guessedSet) {
        if (normalizeChar(g) === norm) return true;
      }
      return false;
    });
  };

  const handleCharClick = (char: string) => {
    if (wordCompleted || wordFailed || gameOver || guessed.has(char)) return;

    const newGuessed = new Set(guessed);
    newGuessed.add(char);
    setGuessed(newGuessed);

    const normC = normalizeChar(char);
    const wordNorms = [...currentWord.word].map(c => normalizeChar(c));
    const isCorrect = wordNorms.includes(normC);

    if (isCorrect) {
      if (checkWordCompleted(currentWord.word, newGuessed)) {
        setWordCompleted(true);
        let pts = 10;
        if (!usedHint) pts += 3;
        setScore(s => s + pts);
      }
    } else {
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        setWordFailed(true);
        setGameOver(true);
      }
    }
  };

  const handleHint = () => {
    if (lives <= 1 || wordCompleted || wordFailed) return;
    setUsedHint(true);
    setLives(l => l - 1);

    const unrevealed = [...currentWord.word].filter(c => c !== ' ' && !isCharRevealed(c));
    if (unrevealed.length > 0) {
      const randomChar = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      const baseNorm = normalizeChar(randomChar);
      const matchedKey = VIETNAMESE_CHARS.find(c => normalizeChar(c) === baseNorm);
      if (matchedKey) {
        const newGuessed = new Set(guessed);
        newGuessed.add(matchedKey);
        setGuessed(newGuessed);

        if (checkWordCompleted(currentWord.word, newGuessed)) {
          setWordCompleted(true);
          setScore(s => s + 10);
        }
      }
    }
  };

  const nextWord = () => {
    if (idx + 1 >= words.length) {
      setGameOver(true);
      setScore(s => s + lives * 5);
    } else {
      setIdx(idx + 1);
      setGuessed(new Set());
      setUsedHint(false);
      setWordCompleted(false);
      setWordFailed(false);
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
          <Text style={{ fontSize: 64, marginBottom: 16 }}>{lives > 0 ? '🏆' : '💔'}</Text>
          <Text style={s.resultTitle}>{lives > 0 ? 'HOÀN THÀNH!' : 'HẾT MẠNG!'}</Text>
          <Text style={s.resultSub}>Cặp âm: {pairType}</Text>
          <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 16 }}>
            Đoán đúng {idx + (wordCompleted ? 1 : 0)}/{words.length} từ
          </Text>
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

  if (!currentWord) return null;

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
            <Text style={s.headerTitle}>Đoán từ</Text>
            <Text style={s.headerSub}>Từ {idx + 1}/{words.length}</Text>
          </View>
          <View style={s.scoreBadge}>
            <Text style={s.scoreText}>⭐ {score}</Text>
          </View>
        </View>

        {/* Lives representation */}
        <View style={s.livesRow}>
          {Array.from({ length: 5 }).map((_, i) => (
            <DoodleIcon key={i} name={i < lives ? 'heart' : 'heart-outline'} size={24} color={i < lives ? '#ef4444' : '#cbd5e1'} />
          ))}
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          {/* Hint Card */}
          <View style={s.hintCard}>
            <View style={s.catBadge}>
              <Text style={s.catText}>{currentWord.category}</Text>
            </View>
            <Text style={s.hintText}>{currentWord.hint}</Text>
          </View>

          {/* Word characters representation */}
          <View style={s.wordDisplay}>
            {[...currentWord.word].map((char, cIdx) => {
              if (char === ' ') return <View key={cIdx} style={{ width: 12 }} />;
              const revealed = isCharRevealed(char);
              return (
                <View key={cIdx} style={[s.charBox, revealed && { backgroundColor: '#ecfdf5', borderColor: '#10b981' }]}>
                  <Text style={[s.charText, revealed && { color: '#059669' }]}>{revealed ? char : '_'}</Text>
                </View>
              );
            })}
          </View>

          {/* Hint powerup */}
          {!wordCompleted && !wordFailed && (
            <Pressable onPress={handleHint} disabled={lives <= 1} style={[s.hintBtn, lives <= 1 && { opacity: 0.5 }]}>
              <DoodleIcon name="bulb-outline" size={16} color="#d97706" />
              <Text style={s.hintBtnText}>GỢI Ý CHỮ CÁI (-1 MẠNG)</Text>
            </Pressable>
          )}

          {/* Keypad */}
          {!wordCompleted && !wordFailed && (
            <View style={s.keyboard}>
              {VIETNAMESE_CHARS.map(char => {
                const isUsed = guessed.has(char);
                const normChar = normalizeChar(char);
                const wordNorms = [...currentWord.word].map(c => normalizeChar(c));
                const isCorrect = isUsed && wordNorms.includes(normChar);
                const isWrong = isUsed && !wordNorms.includes(normChar);

                return (
                  <Pressable key={char} onPress={() => handleCharClick(char)} disabled={isUsed}
                    style={[
                      s.key,
                      isCorrect && { backgroundColor: '#ecfdf5', borderColor: '#10b981' },
                      isWrong && { backgroundColor: '#f1f5f9', borderColor: '#cbd5e1', opacity: 0.5 },
                    ]}>
                    <Text style={[
                      s.keyText,
                      isCorrect && { color: '#10b981' },
                      isWrong && { color: '#94a3b8' },
                    ]}>{char}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Word outcome feedback */}
          {wordCompleted && (
            <View style={s.bannerCompleted}>
              <Text style={s.bannerCompletedText}>Chính xác! 🎉</Text>
              <Pressable onPress={nextWord} style={s.nextBtn}>
                <Text style={s.nextBtnText}>{idx + 1 < words.length ? 'TỪ TIẾP THEO' : 'XEM KẾT QUẢ'}</Text>
              </Pressable>
            </View>
          )}

          {/* Word failed banner — show answer */}
          {wordFailed && !gameOver && currentWord && (
            <View style={s.bannerFailed}>
              <Text style={s.bannerFailedText}>Đáp án: {currentWord.word}</Text>
            </View>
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
  headerTitle: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  scoreBadge: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  scoreText: { fontWeight: '900', fontSize: 13 },
  livesRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 8 },
  hintCard: { backgroundColor: 'white', borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 16, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  catBadge: { backgroundColor: '#f5f3ff', alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1.5, borderColor: '#ddd6fe', marginBottom: 8 },
  catText: { fontSize: 9, fontWeight: '900', color: '#7c3aed' },
  hintText: { fontSize: 14, fontWeight: '800', color: COLORS.text, lineHeight: 20 },
  wordDisplay: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginVertical: 20 },
  charBox: { width: 36, height: 44, borderRadius: 10, borderWidth: 2, borderColor: COLORS.border, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 1.5, height: 1.5 }, shadowOpacity: 1, shadowRadius: 0 },
  charText: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  hintBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#fffbeb', borderRadius: 12, borderWidth: 1.5, borderColor: '#fef3c7', paddingVertical: 8, marginVertical: 4 },
  hintBtnText: { fontSize: 9, fontWeight: '900', color: '#d97706' },
  keyboard: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  key: { width: 32, height: 36, borderRadius: 8, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 1, height: 1 }, shadowOpacity: 1, shadowRadius: 0 },
  keyText: { fontSize: 13, fontWeight: '900', color: COLORS.text },
  bannerCompleted: { gap: 10, marginTop: 10 },
  bannerCompletedText: { fontSize: 16, fontWeight: '900', color: '#10b981', textAlign: 'center' },
  bannerFailed: { marginTop: 10, backgroundColor: '#fef2f2', borderRadius: 12, borderWidth: 1.5, borderColor: '#fecaca', padding: 12, alignItems: 'center' },
  bannerFailedText: { fontSize: 14, fontWeight: '900', color: '#dc2626' },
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
