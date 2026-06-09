import React, { useState } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { audioService } from '@/services/audio';

const PAIR_TYPES = [
  { value: 'N_L', label: 'N / L', short: 'N', description: 'Phân biệt âm mũi và âm bên', color: '#38bdf8', bg: '#f0f9ff', accent: '#0284c7' },
  { value: 'S_X', label: 'S / X', short: 'S', description: 'Phân biệt âm xát răng', color: '#fb923c', bg: '#fff7ed', accent: '#ea580c' },
  { value: 'D_GI_R', label: 'D / GI / R', short: 'D', description: 'Phân biệt âm đầu lưỡi', color: '#34d399', bg: '#f0fdf4', accent: '#16a34a' },
  { value: 'TR_CH', label: 'TR / CH', short: 'TR', description: 'Phân biệt âm quặt lưỡi', color: '#a78bfa', bg: '#faf5ff', accent: '#7c3aed' },
];

const GAMES = [
  {
    id: 'word-challenge',
    title: 'Thử thách từ vựng',
    description: 'Chọn từ đúng hoặc xếp chữ để luyện phân biệt âm thật nhanh.',
    icon: 'puzzle-outline',
    color: '#49B6E5',
    difficulty: 'Dễ',
    difficultyBg: '#e0f2fe',
    difficultyColor: '#0369a1',
    difficultyBorder: '#bae6fd',
    note: 'Phản xạ nhanh',
  },
  {
    id: 'matching-pairs',
    title: 'Nối cặp âm',
    description: 'Lật thẻ tìm cặp từ dễ nhầm lẫn để rèn trí nhớ và tai nghe.',
    icon: 'cards-outline',
    color: '#f43f5e',
    difficulty: 'Trung bình',
    difficultyBg: '#fef3c7',
    difficultyColor: '#b45309',
    difficultyBorder: '#fde68a',
    note: 'Ghi nhớ âm',
  },
  {
    id: 'word-guess',
    title: 'Đoán từ',
    description: 'Tìm đúng chữ cái theo gợi ý trước khi hết lượt đoán.',
    icon: 'search-outline',
    color: '#8b5cf6',
    difficulty: 'Khó',
    difficultyBg: '#ffe4e6',
    difficultyColor: '#be123c',
    difficultyBorder: '#fecdd3',
    note: 'Tư duy chữ',
  },
  {
    id: 'sentence-completion',
    title: 'Hoàn thành câu',
    description: 'Điền từ đúng vào chỗ trống dựa trên ngữ cảnh câu nói.',
    icon: 'sparkles-outline',
    color: '#f59e0b',
    difficulty: 'Trung bình',
    difficultyBg: '#fef3c7',
    difficultyColor: '#b45309',
    difficultyBorder: '#fde68a',
    note: 'Ngữ cảnh',
  },
  {
    id: 'conversation',
    title: 'Mô phỏng hội thoại',
    description: 'Luyện phát âm trong ngữ cảnh thực tế bằng các đoạn hội thoại ngắn.',
    icon: 'chatbubble-ellipses-outline',
    color: '#10b981',
    difficulty: 'Nâng cao',
    difficultyBg: '#d1fae5',
    difficultyColor: '#047857',
    difficultyBorder: '#a7f3d0',
    note: 'Tình huống thật',
  },
];

export default function MinigamesScreen() {
  const router = useRouter();
  const [selectedPair, setSelectedPair] = useState('N_L');

  const handlePlayGame = (gameId: string) => {
    audioService.playClickSound();
    router.push(`/game/${gameId}?pair=${selectedPair}` as any);
  };

  const activePair = PAIR_TYPES.find(p => p.value === selectedPair)!;

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#g)" /></Svg>
        </View>

        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => { audioService.playClickSound(); router.back(); }} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={s.headerIcon}><DoodleIcon name="game-controller-outline" size={20} color="white" /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Trò chơi phát âm</Text>
            <Text style={s.headerSub}>Luyện phát âm qua các trò chơi vui nhộn</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }} showsVerticalScrollIndicator={false}>
          {/* Stats Grid matching Web FE */}
          <View style={s.statsGrid}>
            <View style={[s.statCard, { backgroundColor: '#fff7ed', borderColor: COLORS.border }]}>
              <Text style={s.statCardTitle}>TRÒ CHƠI</Text>
              <Text style={s.statCardVal}>{GAMES.length}</Text>
            </View>
            <View style={[s.statCard, { backgroundColor: '#f0fdf4', borderColor: COLORS.border }]}>
              <Text style={s.statCardTitle}>CẶP ÂM</Text>
              <Text style={s.statCardVal}>{PAIR_TYPES.length}</Text>
            </View>
            <View style={[s.statCard, { backgroundColor: '#faf5ff', borderColor: COLORS.border, flex: 1.4 }]}>
              <Text style={s.statCardTitle}>ĐANG CHỌN</Text>
              <Text style={s.statCardVal} numberOfLines={1}>{activePair.label}</Text>
            </View>
          </View>

          {/* Pair selector */}
          <View>
            <View style={s.sectionHeader}>
              <DoodleIcon name="checkmark-circle-outline" size={14} color={COLORS.primary} />
              <Text style={s.sectionTitle}>CHỌN CẶP ÂM MUỐN LUYỆN</Text>
            </View>
            <View style={s.pairGrid}>
              {PAIR_TYPES.map(p => {
                const isActive = p.value === selectedPair;
                return (
                  <Pressable 
                    key={p.value} 
                    onPress={() => { audioService.playClickSound(); setSelectedPair(p.value); }}
                    style={[
                      s.pairCard, 
                      isActive && { 
                        borderColor: COLORS.text, 
                        backgroundColor: p.bg, 
                        shadowOffset: { width: 4, height: 4 },
                        elevation: 3 
                      }
                    ]}
                  >
                    <View style={[s.pairShort, { backgroundColor: p.color }]}>
                      <Text style={s.pairShortText}>{p.short}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                        <Text style={s.pairLabel}>{p.label}</Text>
                        {isActive && (
                          <View style={[s.activeBadge, { backgroundColor: 'white', borderColor: p.accent }]}>
                            <Text style={[s.activeBadgeText, { color: p.accent }]}>Đang chọn</Text>
                          </View>
                        )}
                      </View>
                      <Text style={s.pairDesc}>{p.description}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Practice Suggestion Card (aside in FE) */}
          <View style={[s.suggestionCard, { backgroundColor: activePair.bg }]}>
            <View style={s.suggestionInner}>
              <View style={s.suggestionHeaderBadge}>
                <DoodleIcon name="flash" size={10} color={activePair.accent} />
                <Text style={[s.suggestionBadgeText, { color: activePair.accent }]}>GỢI Ý LUYỆN TẬP</Text>
              </View>
              <Text style={s.suggestionTitle}>{activePair.label}</Text>
              <Text style={s.suggestionDesc}>
                {activePair.description}. Hãy ưu tiên các trò chơi có phản xạ nhanh và lặp lại nhiều lần để tai nghe quen dần với sự khác biệt.
              </Text>

              <View style={s.suggestionDetails}>
                <View style={s.suggestionDetailBox}>
                  <Text style={s.detailBoxLabel}>BẮT ĐẦU VỚI</Text>
                  <Text style={s.detailBoxVal}>Thử thách từ vựng hoặc Nối cặp âm</Text>
                </View>
                <View style={s.suggestionDetailBox}>
                  <Text style={s.detailBoxLabel}>MỤC TIÊU</Text>
                  <Text style={s.detailBoxVal}>Nghe đúng • Chọn nhanh • Nhớ lâu</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Games list */}
          <View style={{ gap: 14 }}>
            <View style={s.sectionHeader}>
              <DoodleIcon name="game-controller-outline" size={14} color={COLORS.primary} />
              <Text style={s.sectionTitle}>SẴN SÀNG VÀO MÀN CHƠI</Text>
            </View>
            {GAMES.map(g => (
              <Pressable key={g.id} onPress={() => handlePlayGame(g.id)} style={s.gameCard}>
                <View style={s.gameCardContent}>
                  <View style={[s.gameIcon, { backgroundColor: g.color }]}>
                    {g.id === 'matching-pairs'
                      ? <DoodleIcon name="cards-outline" size={28} color="white" />
                      : <DoodleIcon name={g.icon as any} size={28} color="white" />
                    }
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.gameNote}>{g.note.toUpperCase()}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                      <Text style={s.gameTitle}>{g.title}</Text>
                      <View style={[s.diffBadge, { backgroundColor: g.difficultyBg, borderColor: g.difficultyBorder, borderWidth: 1.5 }]}>
                        <Text style={[s.diffText, { color: g.difficultyColor }]}>{g.difficulty}</Text>
                      </View>
                    </View>
                    <Text style={s.gameDesc}>{g.description}</Text>
                  </View>
                </View>
                
                <View style={s.separator} />
                
                <View style={s.gameFooter}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.footerLabel}>CẶP ÂM ÁP DỤNG</Text>
                    <Text style={s.footerVal}>{activePair.label}</Text>
                  </View>
                  <View style={s.playButton}>
                    <Text style={s.playButtonText}>Vào chơi</Text>
                    <DoodleIcon name="arrow-forward" size={14} color="white" style={{ marginLeft: 6 }} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.border, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontFamily: 'Nunito-Black', fontSize: 18, color: COLORS.text },
  headerSub: { fontFamily: 'Nunito-Bold', fontSize: 11, color: COLORS.textSecondary },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  sectionTitle: { fontFamily: 'Nunito-Black', fontSize: 10, color: COLORS.textSecondary, letterSpacing: 1.2 },
  statsGrid: { flexDirection: 'row', gap: 8, width: '100%' },
  statCard: { flex: 1, borderWidth: 2, borderColor: COLORS.border, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  statCardTitle: { fontFamily: 'Nunito-Black', fontSize: 8, color: COLORS.textSecondary, letterSpacing: 0.8 },
  statCardVal: { fontFamily: 'Nunito-Black', fontSize: 18, color: COLORS.text, marginTop: 4 },
  pairGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pairCard: { width: '48%', flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#F8FAFC', borderRadius: 16, borderWidth: 2, borderColor: '#E2E8F0', padding: 10, shadowColor: COLORS.border, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 0, elevation: 1 },
  pairShort: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.border },
  pairShortText: { fontFamily: 'Nunito-Black', fontSize: 10, color: 'white' },
  pairLabel: { fontFamily: 'Nunito-Black', fontSize: 12, color: COLORS.text },
  activeBadge: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 4, paddingVertical: 1 },
  activeBadgeText: { fontFamily: 'Nunito-Black', fontSize: 6, textTransform: 'uppercase' },
  pairDesc: { fontFamily: 'Nunito-Bold', fontSize: 9, color: COLORS.textSecondary, lineHeight: 12, marginTop: 2 },
  suggestionCard: { borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 12, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  suggestionInner: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.border, padding: 14 },
  suggestionHeaderBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: 'white', borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 8, paddingVertical: 3, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 1 },
  suggestionBadgeText: { fontFamily: 'Nunito-Black', fontSize: 9, letterSpacing: 0.5 },
  suggestionTitle: { fontFamily: 'Nunito-Black', fontSize: 20, color: COLORS.text, marginTop: 10 },
  suggestionDesc: { fontFamily: 'Nunito-Bold', fontSize: 12, color: COLORS.textSecondary, lineHeight: 18, marginTop: 6 },
  suggestionDetails: { gap: 8, marginTop: 14 },
  suggestionDetailBox: { backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 8, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  detailBoxLabel: { fontFamily: 'Nunito-Black', fontSize: 8, color: COLORS.textSecondary, letterSpacing: 0.5 },
  detailBoxVal: { fontFamily: 'Nunito-Black', fontSize: 11, color: COLORS.text, marginTop: 2 },
  gameCard: { flexDirection: 'column', alignSelf: 'stretch', backgroundColor: 'white', borderRadius: 24, borderWidth: 3, borderColor: '#1F2937', padding: 20, shadowColor: '#1F2937', shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4, marginBottom: 8 },
  gameCardContent: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  gameIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#1F2937' },
  gameTitle: { fontFamily: 'Nunito-Black', fontSize: 18, color: '#111827' },
  gameNote: { fontFamily: 'Nunito-Black', fontSize: 10, color: '#64748b', letterSpacing: 1.2, marginBottom: 2, textTransform: 'uppercase' },
  gameDesc: { fontFamily: 'Nunito-Bold', fontSize: 13, color: '#4b5563', lineHeight: 18, marginTop: 4 },
  diffBadge: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 3 },
  diffText: { fontFamily: 'Nunito-Black', fontSize: 10 },
  separator: { height: 1.5, backgroundColor: '#1F2937', marginVertical: 14, width: '100%' },
  gameFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' },
  footerLabel: { fontFamily: 'Nunito-Black', fontSize: 9, color: '#64748b', letterSpacing: 0.8, textTransform: 'uppercase' },
  footerVal: { fontFamily: 'Nunito-Black', fontSize: 18, color: '#111827', marginTop: 2 },
  playButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#49B6E5', borderRadius: 12, borderWidth: 2, borderColor: '#1F2937', paddingHorizontal: 16, paddingVertical: 8, shadowColor: '#1F2937', shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  playButtonText: { fontFamily: 'Nunito-Black', fontSize: 13, color: 'white' },
});
