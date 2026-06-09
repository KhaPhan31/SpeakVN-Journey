import { StyleSheet, View, Text, ScrollView, Platform, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useGameStore } from '@/store/useGameStore';
import { COLORS } from '@/utils/constants';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { useEffect, useState, useMemo } from 'react';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import BottomNav from '@/components/ui/BottomNav';
import { Avatar } from '@/components/ui/Avatar';
import { Image as RNImage } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { audioService } from '@/services/audio';
import { storageService } from '@/services/storage';

export default function HomeScreen() {
  const router = useRouter();
  const { user, userProgress, setUser, setUserProgress } = useGameStore();

  const handleNavigate = (path: string, replace = false) => {
    audioService.playClickSound();
    if (replace) {
      router.replace(path as any);
    } else {
      router.push(path as any);
    }
  };

  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState<any[]>([]);
  const [currentLesson, setCurrentLesson] = useState<any>(null);
  const [dailyCompleted, setDailyCompleted] = useState<boolean>(false);
  const [dailyCompletedCount, setDailyCompletedCount] = useState<number>(0);
  const [stats, setStats] = useState({
    streak: 0,
    totalStars: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const token = await storageService.getAccessToken();
      if (!token) {
        router.replace('/(auth)/login');
        return;
      }

      // Load initial state from AsyncStorage for immediate UI display
      const todayStr = new Date().toISOString().split('T')[0];
      try {
        const stored = await AsyncStorage.getItem('speakvn_daily_completed');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.date === todayStr && Array.isArray(parsed.ids)) {
            setDailyCompletedCount(parsed.ids.length);
            setDailyCompleted(parsed.ids.length >= 3);
          }
        }
      } catch (e) {
        console.warn('Failed to load completed challenges from AsyncStorage:', e);
      }

      // 1. Fetch User Stats
      const userRes = await apiService.getMe();
      if (userRes.success && userRes.data) {
        const data = userRes.data;
        const newStats = {
          streak: data.streak ?? data.currentStreakDays ?? 0,
          totalStars: data.totalStars ?? 0,
        };
        setStats(newStats);
        
        // Update store with hasDoneEntryTest and avatar from backend
        if (user) {
          setUser({
            ...user,
            ...data,
            avatar: data.avatarUrl || data.avatar_url || data.avatar || user.avatar,
            hasDoneEntryTest: data.hasDoneEntryTest ?? data.has_done_entry_test ?? user.hasDoneEntryTest ?? false,
          });
        }
        setUserProgress({
          userId: user?.id || '',
          streak: newStats.streak,
          totalStars: newStats.totalStars,
          completedLevels: [], // Would need real data here
          currentLevel: '',
          achievements: []
        });
      }

      // 2. Fetch Badges
      const badgesRes = await apiService.getMyBadges();
      if (badgesRes.success && badgesRes.data) {
        setBadges(Array.isArray(badgesRes.data) ? badgesRes.data : []);
      }

      // 2b. Fetch Daily Challenge status to check if it's completed
      try {
        const [challengesRes, completedRes] = await Promise.all([
          apiService.getDailyChallenges(),
          apiService.getCompletedDailyChallenges(),
        ]);
        if (challengesRes.success && completedRes.success) {
          const total = Array.isArray(challengesRes.data) ? challengesRes.data.length : 3;
          const completedIds = Array.isArray(completedRes.data) ? completedRes.data : [];
          const count = completedIds.length;
          setDailyCompletedCount(count);
          const completed = count >= total && total > 0;
          setDailyCompleted(completed);

          // Update storage cache
          const dbIds = completedIds.map(String);
          await AsyncStorage.setItem('speakvn_daily_completed', JSON.stringify({
            date: todayStr,
            ids: dbIds
          }));
        }
      } catch (err) {
        console.warn('Failed to load completed challenges in dashboard:', err);
      }

      // 3. Fetch Dialects and find active lesson
      const dialectsRes = await apiService.getDialects();
      if (dialectsRes.success && dialectsRes.data && Array.isArray(dialectsRes.data) && dialectsRes.data.length > 0) {
        const userRegion = (user?.region || 'SOUTH').toUpperCase();
        const dialects = dialectsRes.data;
        const dialect = dialects.find((d: any) => {
          const n = d.name?.toUpperCase() ?? '';
          if (userRegion === 'NORTH') return n.includes('BẮC') || n === 'NORTH';
          if (userRegion === 'CENTRAL') return n.includes('TRUNG') || n === 'CENTRAL';
          return n.includes('NAM') || n === 'SOUTH';
        }) ?? dialects[0];

        if (dialect) {
          const levelsRes = await apiService.getLevels(dialect.id);
          if (levelsRes.success && levelsRes.data && Array.isArray(levelsRes.data)) {
            const sortedLevels = [...levelsRes.data].sort((a, b) => {
              const aName = a.name || '';
              const bName = b.name || '';
              const aMatch = aName.match(/Chương\s+(\d+)/i);
              const bMatch = bName.match(/Chương\s+(\d+)/i);
              if (aMatch && bMatch) {
                return parseInt(aMatch[1], 10) - parseInt(bMatch[1], 10);
              }
              const aOrder = a.levelOrder ?? 0;
              const bOrder = b.levelOrder ?? 0;
              if (aOrder !== bOrder) {
                return aOrder - bOrder;
              }
              return aName.localeCompare(bName, 'vi', { numeric: true });
            });
            const active = sortedLevels.find((l: any) => !l.isCompleted && !l.isLocked);
            if (active) {
              setCurrentLesson({
                id: active.id,
                title: active.name,
                description: `Bài học • Màn ${active.levelOrder || 1}`,
                progress: active.starsEarned ? Math.round((active.starsEarned / 3) * 100) : 0,
                dialectId: dialect.id
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      await storageService.removeTokens();
      await storageService.removeUser();
      router.replace('/(auth)/login');
    } finally {
      setLoading(false);
    }
  };

  const username = user?.username ?? 'Người chơi';

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <DoodleLoading message="Đang khởi động..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#grid)" />
          </Svg>
        </View>

        <View style={styles.topBar}>
          <Pressable style={styles.appLogo} onPress={() => handleNavigate('/(tabs)', true)}>
            <Text style={styles.logoText}>speakvn</Text>
          </Pressable>
          <View style={styles.statsRow}>
            <View style={[styles.statPill, { backgroundColor: '#FFF7ED', borderColor: '#F97316' }]}>
              <DoodleIcon name="flame" size={14} color="#F97316" />
              <Text style={[styles.statText, { color: '#C2410C' }]}>{stats.streak}</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: '#FEF9C3', borderColor: '#EAB308' }]}>
              <DoodleIcon name="star" size={14} color="#EAB308" />
              <Text style={[styles.statText, { color: '#854D0E' }]}>{stats.totalStars}</Text>
            </View>
            <Pressable 
              style={({ pressed }) => [
                styles.profileBadge,
                pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
              ]} 
              onPress={() => handleNavigate('/modal')}
            >
              <Avatar uri={user?.avatar} name={username} size={24} borderRadius={6} />
              <View style={styles.profileInfoMini}>
                <Text style={styles.profileNameMini} numberOfLines={1}>{username}</Text>
                <Text style={styles.profileRoleMini}>HỌC VIÊN</Text>
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.contentWrapper}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.badgeContainer}>
              <View style={styles.badge}>
                <DoodleIcon name="leaf" size={14} color={COLORS.primary} />
                <Text style={styles.badgeText}>TIẾN ĐỘ HỌC VIÊN</Text>
              </View>
            </View>

            <View style={styles.heroSection}>
              <Text style={styles.greetingText}>Xin chào {username},</Text>
              <Text style={styles.heroTitle}>
                Học vui hơn với một giao diện <Text style={styles.highlightText}>phác thảo.</Text>
              </Text>
              <Text style={styles.heroSubtitle}>
                Tiếp tục lộ trình, mở khóa huy hiệu và luyện tập theo phong cách doodle: nhẹ nhàng, rõ ràng, dễ dùng và có điểm nhấn.
              </Text>
            </View>

            <View style={styles.actionRow}>
            <Button
              variant="doodle"
              title="Đi tiếp lộ trình"
              onPress={() => router.push('/(tabs)/explore')}
              style={{ flex: 1, height: 52, paddingHorizontal: 8 }}
              textStyle={{ fontSize: 11 }}
            />
            <Button
              variant="outline"
              title="Hồ sơ"
              onPress={() => router.push('/modal')}
              style={{ flex: 1, height: 52, borderRadius: 16 }}
              textStyle={{ fontSize: 11 }}
            />
          </View>

            {/* Practice Zone - Synchronizing mobile with web */}
            <Text style={styles.practiceTitle}>LUYỆN TẬP & THỬ THÁCH</Text>
            <View style={styles.practiceGrid}>
              <Pressable 
                onPress={() => handleNavigate('/daily-challenge')} 
                style={[
                  styles.practiceCard, 
                  { backgroundColor: '#fff7ed', borderColor: '#fb923c' },
                  !dailyCompleted && {
                    borderColor: '#ef4444',
                    borderWidth: 3,
                    shadowOffset: { width: 5, height: 5 },
                    shadowColor: '#ef4444',
                  }
                ]}
              >
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#fb923c' }, !dailyCompleted && { borderColor: '#ef4444' }]}>
                  <DoodleIcon name="calendar" size={20} color="white" />
                </View>
                <Text style={[styles.practiceCardTitle, !dailyCompleted && { color: '#ef4444' }]}>Thử thách hàng ngày</Text>
                <Text style={styles.practiceCardDesc}>Thử thách phát âm hàng ngày cùng AI feedback</Text>
                {!dailyCompleted && (
                  <View style={styles.hotBadge}>
                    <DoodleIcon name="flame" size={10} color="white" style={{ marginRight: 2 }} />
                    <Text style={styles.hotBadgeText}>Chưa hoàn thành!</Text>
                  </View>
                )}
              </Pressable>

              <Pressable onPress={() => handleNavigate('/tournament')} style={[styles.practiceCard, { backgroundColor: '#fffbeb', borderColor: '#f59e0b' }]}>
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#f59e0b' }]}>
                  <DoodleIcon name="trophy" size={20} color="white" />
                </View>
                <Text style={styles.practiceCardTitle}>Giải đấu tuần</Text>
                <Text style={styles.practiceCardDesc}>Thi tài phát âm và vinh danh bảng vàng tuần</Text>
              </Pressable>

              <Pressable onPress={() => handleNavigate('/minigames')} style={[styles.practiceCard, { backgroundColor: '#f0f9ff', borderColor: '#38bdf8' }]}>
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#38bdf8' }]}>
                  <DoodleIcon name="game-controller" size={20} color="white" />
                </View>
                <Text style={styles.practiceCardTitle}>Trò chơi luyện âm</Text>
                <Text style={styles.practiceCardDesc}>5 trò chơi luyện âm thú vị (Nối từ, Đoán chữ...)</Text>
              </Pressable>

              <Pressable onPress={() => handleNavigate('/roadmap')} style={[styles.practiceCard, { backgroundColor: '#f0fdf4', borderColor: '#34d399' }]}>
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#34d399' }]}>
                  <DoodleIcon name="map" size={20} color="white" />
                </View>
                <Text style={styles.practiceCardTitle}>Lộ trình học</Text>
                <Text style={styles.practiceCardDesc}>Chi tiết các cấp độ phân biệt âm chuẩn xác</Text>
              </Pressable>



              <Pressable onPress={() => handleNavigate('/friends')} style={[styles.practiceCard, { backgroundColor: '#fef2f2', borderColor: '#f87171' }]}>
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#f87171' }]}>
                  <DoodleIcon name="people" size={20} color="white" />
                </View>
                <Text style={styles.practiceCardTitle}>Bạn bè</Text>
                <Text style={styles.practiceCardDesc}>Kết nối và thi đua cùng học viên khác</Text>
              </Pressable>

              <Pressable onPress={() => handleNavigate('/achievements')} style={[styles.practiceCard, { backgroundColor: '#fdf4ff', borderColor: '#e879f9' }]}>
                <View style={[styles.practiceIconWrapper, { backgroundColor: '#e879f9' }]}>
                  <DoodleIcon name="medal" size={20} color="white" />
                </View>
                <Text style={styles.practiceCardTitle}>Thành tựu</Text>
                <Text style={styles.practiceCardDesc}>Sưu tầm huy hiệu và theo dõi tiến độ</Text>
              </Pressable>

              <Pressable 
                onPress={() => handleNavigate('/pronunciation-model')} 
                style={[
                  styles.practiceCard, 
                  { backgroundColor: '#ecfeff', borderColor: '#06b6d4' },
                  !!user?.hasDoneEntryTest && {
                    width: '100%',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    paddingVertical: 14,
                    paddingHorizontal: 16
                  }
                ]}
              >
                <View style={[
                  styles.practiceIconWrapper, 
                  { backgroundColor: '#06b6d4' },
                  !!user?.hasDoneEntryTest && { marginBottom: 0 }
                ]}>
                  <DoodleIcon name="volume-high" size={20} color="white" />
                </View>
                {!!user?.hasDoneEntryTest ? (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.practiceCardTitle}>Mô hình phát âm</Text>
                    <Text style={styles.practiceCardDesc}>Mô phỏng khẩu hình miệng 2D sinh động</Text>
                  </View>
                ) : (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.practiceCardTitle}>Mô hình phát âm</Text>
                    <Text style={styles.practiceCardDesc}>Mô phỏng khẩu hình miệng 2D sinh động</Text>
                  </View>
                )}
              </Pressable>


            </View>

            {/* Progress Card with Real Data */}
            <Card variant="doodle" style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>TIẾN ĐỘ HÔM NAY</Text>
                <View style={styles.percentBadge}>
                  <Text style={styles.percentText}>{currentLesson?.progress || 0}%</Text>
                </View>
              </View>

              {loading ? (
                <DoodleLoading message="Đang tải hộp thư..." />
              ) : currentLesson ? (
                <View style={styles.innerLessonCard}>
                  <View style={styles.lessonIconContainer}>
                    <DoodleIcon name="play-circle" size={24} color={COLORS.text} />
                  </View>
                  <View style={styles.lessonInfo}>
                    <Text style={styles.lessonSubtitle}>{currentLesson.description}</Text>
                    <Text style={styles.lessonTitle}>{currentLesson.title}</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.innerLessonCard}>
                  <View style={styles.lessonIconContainer}>
                    <DoodleIcon name="map-outline" size={24} color={COLORS.text} />
                  </View>
                  <View style={styles.lessonInfo}>
                    <Text style={styles.lessonSubtitle}>Lộ trình của bạn</Text>
                    <Text style={styles.lessonTitle}>Bắt đầu bài học đầu tiên</Text>
                  </View>
                </View>
              )}

              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarBackground}>
                  <View style={[styles.progressBarFill, { width: `${currentLesson?.progress || 0}%` }]} />
                </View>
                <Text style={styles.progressTargetText}>{currentLesson?.progress || 0}%</Text>
              </View>
              
              <Pressable style={styles.continueLink} onPress={() => handleNavigate('/(tabs)/explore')}>
                <Text style={styles.continueLinkText}>Tiếp tục học</Text>
                <DoodleIcon name="chevron-forward" size={14} color={COLORS.textSecondary} />
              </Pressable>
            </Card>

            {/* Badges with Real Data */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Huy hiệu đã mở khóa</Text>
                <Text style={styles.sectionSubtitle}>Bộ sưu tập nhỏ để ghi nhận tiến bộ của bạn.</Text>
              </View>
              <Pressable onPress={() => handleNavigate('/achievements')}>
                <Text style={styles.viewAllText}>Xem tất cả</Text>
              </Pressable>
            </View>

            <Card variant="doodle" style={styles.achievementCard}>
              {badges.length > 0 ? (
                <View style={styles.badgeGrid}>
                  {badges.slice(0, 4).map((b, i) => {
                    const bData = b.badge ?? b;
                    return (
                      <View key={b.id || i} style={styles.badgeItem}>
                        <View style={styles.badgeIconContainer}>
                          {bData.iconUrl ? (
                            <RNImage source={{ uri: bData.iconUrl }} style={{ width: 28, height: 28 }} resizeMode="contain" />
                          ) : (
                            <DoodleIcon name="trophy" size={20} color="#D97706" />
                          )}
                        </View>
                        <Text style={styles.badgeItemText} numberOfLines={1}>{bData.name}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyBadges}>
                  <View style={[styles.badgeIconContainer, { opacity: 0.3 }]}>
                    <DoodleIcon name="trophy-outline" size={24} color={COLORS.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.emptyBadgesTitle}>Chưa có huy hiệu</Text>
                    <Text style={styles.emptyBadgesText}>Hoàn thành bài học để mở khóa.</Text>
                  </View>
                </View>
              )}
            </Card>

            {/* Daily Goal Card mimicking web */}
            <View style={styles.dailyGoalCard}>
              <View style={styles.goalBadge}>
                <Text style={styles.goalBadgeText}>MỤC TIÊU HÔM NAY</Text>
              </View>
              <Text style={styles.goalTitle}>Hoàn thành bài học mới để giữ nhịp học tập.</Text>
              <Text style={styles.goalSubtitle}>Một bước nhỏ mỗi ngày sẽ giúp lộ trình của bạn luôn trôi chảy và rõ ràng.</Text>
              <Button
                variant="primary"
                title="Bắt đầu ngay"
                onPress={() => router.push('/(tabs)/explore')}
                style={styles.goalButton}
                textStyle={{ color: COLORS.text, fontSize: 13 }}
              />
            </View>
          </ScrollView>

          <BottomNav activeTab="home" />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentWrapper: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  appLogo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 4,
  },
  statIcon: {
    fontSize: 14,
  },
  statText: {
    fontSize: 12,
    fontWeight: '900',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 3,
    gap: 6,
    maxWidth: 120,
  },
  avatarMini: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: 'white',
    fontWeight: '900',
    fontSize: 12,
  },
  profileInfoMini: {
    flexShrink: 1,
  },
  profileNameMini: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },
  profileRoleMini: {
    fontSize: 7,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  menuContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingBottom: 0,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  menuScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  menuChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  menuChipActive: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary + '30',
  },
  menuChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  menuChipTextActive: {
    color: COLORS.primary,
    fontWeight: '900',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  badgeContainer: {
    marginBottom: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 6,
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  heroSection: {
    marginBottom: 24,
  },
  greetingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 40,
    marginBottom: 12,
  },
  highlightText: {
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  heroSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 32,
  },
  progressCard: {
    padding: 20,
    marginBottom: 32,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  percentBadge: {
    backgroundColor: '#F1C46F',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  percentText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },
  innerLessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFAF2',
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginBottom: 20,
    gap: 12,
  },
  lessonIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '20',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonInfo: {
    flex: 1,
  },
  lessonSubtitle: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  lessonTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  progressBarBackground: {
    flex: 1,
    height: 12,
    backgroundColor: 'white',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  progressTargetText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.text,
  },
  continueLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  continueLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  achievementCard: {
    padding: 20,
    marginBottom: 32,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  badgeItem: {
    width: '47%',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  badgeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F1C46F33',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeItemText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  emptyBadgesTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  emptyBadgesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  dailyGoalCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: COLORS.border,
    padding: 20,
    shadowColor: COLORS.border,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginBottom: 20,
  },
  goalBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 12,
  },
  goalBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: 'white',
    letterSpacing: 1,
  },
  goalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: 'white',
    lineHeight: 28,
    marginBottom: 12,
  },
  goalSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 20,
    marginBottom: 20,
  },
  goalButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#7DD3FC',
    paddingHorizontal: 20,
    height: 44,
  },
  practiceTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 1.2,
    marginTop: 20,
    marginBottom: 10,
  },
  practiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  practiceCard: {
    width: '48%',
    borderRadius: 20,
    borderWidth: 2.5,
    padding: 12,
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  practiceIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  practiceCardTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 2,
  },
  practiceCardDesc: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.textSecondary,
    lineHeight: 13,
  },
  hotBadge: {
    position: 'absolute',
    top: -10,
    right: -6,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  hotBadgeText: {
    color: 'white',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});

