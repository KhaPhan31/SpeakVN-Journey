import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import BottomNav from '@/components/ui/BottomNav';
import { DoodleLoading } from '@/components/ui/DoodleLoading';

const SKILL_META: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  LISTENING: { icon: 'headset', color: '#6366f1', bg: '#e0e7ff', label: 'Luyện nghe' },
  SPEAKING: { icon: 'mic', color: '#f59e0b', bg: '#fef3c7', label: 'Luyện nói' },
  WRITING: { icon: 'pencil', color: '#10b981', bg: '#d1fae5', label: 'Luyện viết' },
  READING: { icon: 'book', color: '#ec4899', bg: '#fce7f3', label: 'Luyện đọc' },
  MIXED: { icon: 'sparkles', color: '#f59e0b', bg: '#fef3c7', label: 'Ôn tập' },
};

const translateText = (text: string) => {
  if (!text) return '';
  let result = text;
  
  // 1. Replace "miền <region>" phrases first to avoid double "miền"
  result = result.replace(/miền\s+CENTRAL/gi, 'miền Trung');
  result = result.replace(/miền\s+NORTH/gi, 'miền Bắc');
  result = result.replace(/miền\s+SOUTH/gi, 'miền Nam');
  
  // 2. Replace standalone region names
  result = result.replace(/CENTRAL/gi, 'Miền Trung');
  result = result.replace(/NORTH/gi, 'Miền Bắc');
  result = result.replace(/SOUTH/gi, 'Miền Nam');
  
  return result;
};

export default function CustomJourneyScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [path, setPath] = useState<any>(null);

  useEffect(() => {
    const fetchPath = async () => {
      try {
        const res = await apiService.getMyCustomPath();
        if (res.success && res.data) {
          setPath(res.data);
        }
      } catch (err) {
        // no path assigned
      } finally {
        setLoading(false);
      }
    };
    fetchPath();
  }, []);

  const roadmapNodes = useMemo(() => {
    if (!path || !path.levels) return [];

    const hasQuizzes = path.levels.some((l: any) => l.quizzes && l.quizzes.length > 0);

    if (hasQuizzes) {
      const allQuizzes: any[] = [];
      path.levels.forEach((level: any) => {
        level.quizzes.forEach((quiz: any) => {
          allQuizzes.push({ ...quiz, levelName: level.levelName, region: level.region });
        });
      });

      return allQuizzes.map((quiz, index) => {
        let type: 'completed' | 'active' | 'locked' = 'locked';
        let stars = 0;
        if (quiz.score >= 80) stars = 3;
        else if (quiz.score >= 60) stars = 2;
        else if (quiz.score >= 40) stars = 1;

        let allPreviousCompleted = true;
        for (let j = 0; j < index; j++) {
          if (!allQuizzes[j].isCompleted) {
            allPreviousCompleted = false;
            break;
          }
        }
        if (allPreviousCompleted && quiz.isCompleted) type = 'completed';
        else if (allPreviousCompleted && !quiz.isCompleted) type = 'active';
        else { type = 'locked'; stars = 0; }

        return {
          id: quiz.quizId,
          title: quiz.title,
          type,
          stars,
          skillType: (quiz.skillType || 'MIXED').toString().toUpperCase(),
          quiz,
          position: { x: index, y: index % 2 === 0 ? 50 : (index % 4 === 1 ? 25 : 75) },
        };
      });
    }

    // AI flow without quizzes, fallback to levels
    return path.levels.map((level: any, index: number) => {
      const type = index === 0 ? 'active' : 'locked';
      return {
        id: level.levelId,
        title: level.levelName,
        type,
        stars: 0,
        skillType: 'MIXED',
        quiz: {
          quizId: level.levelId,
          title: level.levelName,
          skillType: 'MIXED',
          isCompleted: false,
        },
        position: { x: index, y: index % 2 === 0 ? 50 : (index % 4 === 1 ? 25 : 75) },
      };
    });
  }, [path]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <DoodleLoading message="Đang tải lộ trình riêng..." />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#g)" />
          </Svg>
        </View>

        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={s.headerTitle} numberOfLines={1}>{translateText(path?.title) || 'LỘ TRÌNH CÁ NHÂN HÓA'}</Text>
          </View>
        </View>

        {!path ? (
          <View style={s.emptyContainer}>
            <View style={s.emptyIconWrapper}>
              <DoodleIcon name="rocket" size={48} color="#49B6E5" />
            </View>
            <Text style={s.emptyTitle}>Chưa có lộ trình riêng</Text>
            <Text style={s.emptyDesc}>Giảng viên chưa thiết lập lộ trình học tập cá nhân hóa dành riêng cho bạn. Hãy quay lại sau nhé!</Text>
            <Pressable style={s.btnPrimary} onPress={() => router.push('/roadmap')}>
              <Text style={s.btnPrimaryText}>Hành trình chính</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
              <View style={s.bannerCard}>
                <View style={s.bannerIcon}>
                  <DoodleIcon name="sparkles" size={32} color="white" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.bannerTag}>CÁ NHÂN HÓA</Text>
                  <Text style={s.bannerTitle}>HÀNH TRÌNH CHINH PHỤC CỦA BẠN</Text>
                  <Text style={s.bannerDesc}>"{translateText(path.description)}"</Text>
                </View>
                <View style={s.bannerCount}>
                   <Text style={s.bannerCountNum}>{roadmapNodes.length}</Text>
                   <Text style={s.bannerCountLabel}>BÀI HỌC</Text>
                </View>
              </View>
            </View>

            {roadmapNodes.length === 0 ? (
              <View style={[s.emptyContainer, { marginTop: 20 }]}>
                <DoodleIcon name="compass-outline" size={48} color="#cbd5e1" />
                <Text style={s.emptyDesc}>Lộ trình chưa có bài học</Text>
              </View>
            ) : (
              <View style={s.roadmapWrapper}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.scrollH}>
                  <View style={{
                    width: roadmapNodes.length * 160 + 160,
                    height: 360,
                    justifyContent: 'center'
                  }}>
                    {/* Background SVG paths */}
                    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                      {roadmapNodes.map((node: any, i: number) => {
                        if (i === 0) return null;
                        const prev = roadmapNodes[i - 1];
                        const prevX = prev.position.x * 160 + 80;
                        const prevY = (prev.position.y / 100) * 320 + 20;
                        const nextX = node.position.x * 160 + 80;
                        const nextY = (node.position.y / 100) * 320 + 20;

                        const color = prev.type === 'completed' ? '#49B6E5' : '#cbd5e1';
                        const pathD = `M ${prevX} ${prevY} C ${prevX + 60} ${prevY}, ${nextX - 60} ${nextY}, ${nextX} ${nextY}`;

                        return (
                          <Path
                            key={`path-${i}`}
                            d={pathD}
                            fill="none"
                            stroke={color}
                            strokeWidth="4"
                            strokeDasharray="8 8"
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </Svg>

                    {/* Nodes */}
                    {roadmapNodes.map((node: any, i: number) => {
                      const skill = SKILL_META[node.skillType] || SKILL_META['MIXED'];
                      const isLocked = node.type === 'locked';
                      const isCompleted = node.type === 'completed';
                      const isActive = node.type === 'active';
                      const leftPos = node.position.x * 160 + 80;
                      const topPos = (node.position.y / 100) * 320 + 20;

                      return (
                        <View
                          key={node.id}
                          style={[
                            s.nodeAbsolute,
                            { left: leftPos - 48, top: topPos - 48 } // center the 96x96 node
                          ]}
                        >
                          <Pressable
                            style={({ pressed }) => [
                              s.nodeBtn,
                              isLocked && s.nodeLocked,
                              isCompleted && s.nodeCompleted,
                              isActive && s.nodeActive,
                              { transform: [{ scale: pressed && !isLocked ? 0.95 : 1 }] }
                            ]}
                            onPress={() => {
                              if (!isLocked) {
                                router.push(`/game/${node.id}?customPathId=${path.id}` as any);
                              }
                            }}
                          >
                            <View style={[
                                s.nodeInner,
                                !isLocked && { backgroundColor: skill.bg },
                                isLocked && { backgroundColor: '#f1f5f9' }
                              ]}>
                              {isLocked ? (
                                <DoodleIcon name="lock-closed" size={28} color="#94a3b8" />
                              ) : (
                                <DoodleIcon name={skill.icon as any} size={32} color={skill.color} />
                              )}
                            </View>

                            {isCompleted && (
                              <>
                                <View style={s.nodeBadgeCheck}>
                                  <DoodleIcon name="checkmark-circle" size={24} color="#34d399" />
                                </View>
                                <View style={s.nodeStars}>
                                  {[1, 2, 3].map((star) => (
                                    <DoodleIcon
                                      key={star}
                                      name="star"
                                      size={12}
                                      color={star <= node.stars ? '#f59e0b' : '#cbd5e1'}
                                    />
                                  ))}
                                </View>
                              </>
                            )}

                            {isActive && (
                              <View style={s.nodeBadgePlay}>
                                <DoodleIcon name="play-circle" size={32} color="#f97316" />
                              </View>
                            )}
                          </Pressable>

                          <View style={s.nodeLabelContainer}>
                            <Text style={[s.nodeTitleText, isLocked && { color: '#94a3b8' }]} numberOfLines={2}>
                              {node.title}
                            </Text>
                            {!isLocked && (
                              <Text style={[s.nodeLabelSkill, { color: isActive ? '#49B6E5' : '#94a3b8' }]}>
                                {skill.label}
                              </Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            )}
          </ScrollView>
        )}
        <BottomNav activeTab="custom-journey" />
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
    gap: 12,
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
    borderColor: COLORS.text,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  headerTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 16,
    color: COLORS.text,
    textTransform: 'uppercase',
  },
  headerSub: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: '#f97316',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconWrapper: {
    width: 80,
    height: 80,
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#1f2937',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  emptyTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 20,
    color: COLORS.text,
    textTransform: 'uppercase',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: 'Nunito-Bold',
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  btnPrimary: {
    backgroundColor: '#49B6E5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: COLORS.text,
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  btnPrimaryText: {
    color: 'white',
    fontFamily: 'Nunito-Black',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: COLORS.text,
    marginBottom: 32,
    shadowColor: '#1f2937',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    gap: 16,
  },
  bannerIcon: {
    width: 64,
    height: 64,
    backgroundColor: '#49B6E5',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.text,
    transform: [{ rotate: '-5deg' }],
  },
  bannerTag: {
    color: '#49B6E5',
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 4,
  },
  bannerTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 18,
    color: COLORS.text,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bannerDesc: {
    fontFamily: 'Nunito-Bold',
    fontSize: 13,
    color: '#64748b',
    fontStyle: 'italic',
  },
  bannerCount: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.text,
    alignItems: 'center',
  },
  bannerCountNum: {
    fontFamily: 'Nunito-Black',
    fontSize: 24,
    color: COLORS.text,
  },
  bannerCountLabel: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: '#94a3b8',
  },
  roadmapWrapper: {
    marginTop: 20,
    paddingVertical: 20,
  },
  scrollH: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  nodeAbsolute: {
    position: 'absolute',
    width: 96,
    alignItems: 'center',
    zIndex: 10,
  },
  nodeBtn: {
    width: 80,
    height: 80,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: COLORS.text,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  nodeInner: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  nodeLocked: {
    borderColor: '#cbd5e1',
    shadowColor: 'transparent',
    opacity: 0.8,
  },
  nodeCompleted: {
    borderColor: COLORS.text,
  },
  nodeActive: {
    borderColor: '#49B6E5',
    borderWidth: 4,
    shadowColor: '#49B6E5',
    shadowOpacity: 0.5,
  },
  nodeBadgeCheck: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  nodeBadgePlay: {
    position: 'absolute',
    top: -12,
    right: -12,
    backgroundColor: 'white',
    borderRadius: 16,
  },
  nodeStars: {
    position: 'absolute',
    bottom: -12,
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.text,
  },
  nodeLabelContainer: {
    marginTop: 16,
    alignItems: 'center',
    width: 120,
  },
  nodeTitleText: {
    fontFamily: 'Nunito-Black',
    fontSize: 12,
    color: COLORS.text,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  nodeLabelSkill: {
    fontFamily: 'Nunito-Black',
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 2,
  },
});
