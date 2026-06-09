import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable, RefreshControl, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';

const SKILL_META: Record<string, { icon: any; color: string; label: string }> = {
  LISTENING: { icon: 'headset-outline', color: '#6366f1', label: 'Nghe' },
  SPEAKING: { icon: 'mic-outline', color: '#f59e0b', label: 'Nói' },
  WRITING: { icon: 'create-outline', color: '#10b981', label: 'Viết' },
  READING: { icon: 'book-outline', color: '#ec4899', label: 'Đọc' },
};

export default function LevelDetailScreen() {
  const router = useRouter();
  const { levelId, levelName } = useLocalSearchParams<{ levelId: string; levelName: string }>();

  const [loading, setLoading] = useState(true);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!levelId) return;
    try {
      const pRes = await apiService.getLevelProgress(levelId);
      if (pRes.success && pRes.data) {
        const data = pRes.data;
        setProgress(data);
        const list = data.quizzes || [];
        setQuizzes(Array.isArray(list) ? list : []);
      }
    } catch { } finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, [levelId]);

  const getSkillMeta = (quiz: any) => {
    const skill = (quiz.skillType || quiz.skill_type || 'READING').toUpperCase();
    return SKILL_META[skill] || SKILL_META.READING;
  };

  const getQuizStatus = (quiz: any) => {
    return {
      done: quiz.completed === true || quiz.isCompleted === true,
      stars: quiz.starsEarned || 0,
      score: quiz.highestScore || 0
    };
  };

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <DoodleLoading message="Đang tải bài học..." />
    </View>
  );

  const completedCount = quizzes.filter(q => getQuizStatus(q).done).length;
  const pct = quizzes.length > 0 ? Math.round((completedCount / quizzes.length) * 100) : 0;

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#g)" /></Svg>
        </View>

        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle} numberOfLines={1}>{decodeURIComponent(levelName || 'Cấp độ')}</Text>
            <Text style={s.headerSub}>{completedCount}/{quizzes.length} bài hoàn thành</Text>
          </View>
        </View>

        {/* Progress */}
        <View style={s.progressCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={s.progressLabel}>Tiến độ cấp độ này</Text>
            <Text style={[s.progressLabel, { color: COLORS.primary }]}>{pct}%</Text>
          </View>
          <View style={s.progressBg}>
            <View style={[s.progressFill, { width: `${pct}%` as any }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 12 }}>
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: COLORS.primary }]}>{completedCount}</Text>
              <Text style={s.statLabel}>HOÀN THÀNH</Text>
            </View>
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: '#F59E0B' }]}>{progress?.totalStars || 0}</Text>
              <Text style={s.statLabel}>TỔNG SAO</Text>
            </View>
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: '#10B981' }]}>{quizzes.length - completedCount}</Text>
              <Text style={s.statLabel}>CÒN LẠI</Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}>
          {quizzes.length === 0 ? (
            <View style={{ paddingVertical: 60, alignItems: 'center', gap: 10 }}>
              <Text style={{ fontSize: 48 }}>📚</Text>
              <Text style={{ fontSize: 18, fontWeight: '900', color: COLORS.text }}>Chưa có bài học</Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textSecondary }}>Cấp độ này chưa có nội dung.</Text>
            </View>
          ) : (() => {
            const sortedQuizzes = [...quizzes].sort((a, b) => {
              const aOrder = a.orderIndex ?? a.order_index ?? 0;
              const bOrder = b.orderIndex ?? b.order_index ?? 0;
              return aOrder - bOrder;
            });
            return sortedQuizzes.map((quiz, i) => {
              const m = getSkillMeta(quiz);
              const st = getQuizStatus(quiz);
              const name = quiz.quizName || quiz.name || quiz.title || `Bài ${i + 1}`;
              const desc = quiz.description || `${quiz.questionCount ?? '?'} câu hỏi`;

              // Calculate lock status: first quiz is unlocked, others require previous quiz completed with >= 2 stars
              let isQuizUnlocked = false;
              if (i === 0) {
                isQuizUnlocked = true;
              } else {
                const prevQuiz = sortedQuizzes[i - 1];
                const prevStatus = getQuizStatus(prevQuiz);
                if (prevStatus.done && prevStatus.stars >= 2) {
                  isQuizUnlocked = true;
                }
              }
              if (st.done) {
                isQuizUnlocked = true;
              }

              return (
                <Pressable 
                  key={quiz.quizId || quiz.id} 
                  onPress={() => {
                    const targetId = quiz.quizId || quiz.id;
                    if (isQuizUnlocked) {
                      router.push(`/game/${targetId}` as any);
                    } else {
                      Alert.alert(
                        'Bài học đang khóa 🔒',
                        'Bạn cần hoàn thành bài học trước đó và đạt tối thiểu 2 sao để mở khóa bài học này.'
                      );
                    }
                  }} 
                  style={[s.quizCard, st.done && s.quizDone, !isQuizUnlocked && s.quizLocked]}
                >
                  <View style={[s.quizIcon, { backgroundColor: isQuizUnlocked ? m.color + '20' : '#F1F5F9', borderColor: isQuizUnlocked ? COLORS.border : '#E2E8F0' }]}>
                    <DoodleIcon name={isQuizUnlocked ? m.icon : 'lock-closed'} size={22} color={isQuizUnlocked ? m.color : '#94A3B8'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.quizName, !isQuizUnlocked && { color: '#94A3B8' }]} numberOfLines={2}>{name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      {isQuizUnlocked && (
                        <View style={[s.skillChip, { backgroundColor: m.color + '20' }]}>
                          <Text style={[s.skillChipText, { color: m.color }]}>{m.label}</Text>
                        </View>
                      )}
                      <Text style={s.quizDesc}>{desc}</Text>
                    </View>
                    {st.done && st.stars > 0 && (
                      <Text style={s.starsText}>{'⭐'.repeat(Math.min(3, st.stars))} {st.stars} sao · {st.score}%</Text>
                    )}
                  </View>
                  {isQuizUnlocked ? (
                    st.done ? (
                      <DoodleIcon name="checkmark-circle" size={26} color="#10B981" />
                    ) : (
                      <View style={s.playBtn}><DoodleIcon name="play" size={14} color="white" /></View>
                    )
                  ) : (
                    <DoodleIcon name="lock-closed" size={20} color="#94A3B8" />
                  )}
                </Pressable>
              );
            });
          })()}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  progressCard: { backgroundColor: 'white', margin: 16, marginBottom: 0, borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 16, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  progressLabel: { fontSize: 12, fontWeight: '900', color: COLORS.text },
  progressBg: { height: 14, backgroundColor: '#F1F5F9', borderRadius: 7, borderWidth: 1.5, borderColor: COLORS.border, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 7 },
  statItem: { alignItems: 'center' },
  statVal: { fontSize: 22, fontWeight: '900' },
  statLabel: { fontSize: 8, fontWeight: '900', color: COLORS.textSecondary },
  quizCard: { backgroundColor: 'white', borderRadius: 18, borderWidth: 2.5, borderColor: COLORS.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  quizDone: { backgroundColor: '#F0FDF4', borderColor: '#A7F3D0' },
  quizLocked: { backgroundColor: '#F8FAFC', borderColor: '#CBD5E1', opacity: 0.65, shadowOpacity: 0 },
  quizIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.border },
  quizName: { fontSize: 14, fontWeight: '900', color: COLORS.text, lineHeight: 20 },
  skillChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  skillChipText: { fontSize: 9, fontWeight: '900' },
  quizDesc: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  starsText: { fontSize: 11, fontWeight: '700', color: '#D97706', marginTop: 4 },
  playBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.border, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
});
