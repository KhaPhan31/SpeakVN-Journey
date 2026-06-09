import { StyleSheet, View, Text, ScrollView, Pressable, Image as RNImage, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';
import Svg, { Path, Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { useGameStore } from '@/store/useGameStore';
import BottomNav from '@/components/ui/BottomNav';
import { Avatar } from '@/components/ui/Avatar';

const { width } = Dimensions.get('window');

const DIALECT_ORDER = ['NORTH', 'CENTRAL', 'SOUTH'];

const DIALECT_META: Record<string, any> = {
  NORTH: {
    viName: 'Miền Bắc',
    abbr: 'Bắc',
    color: '#6366f1',
    tagline: 'Sửa ngọng phụ âm N/L & phát âm chuẩn giọng Bắc',
    icon: 'temple-north',
    iconType: 'Ionicons',
    description: 'Chinh phục phát âm chuẩn — nền tảng của tiếng Việt quy chuẩn.',
    photo: require('../../assets/images/mienbac.png'),
    gradient: ['#6366f1', '#4338ca'],
  },
  CENTRAL: {
    viName: 'Miền Trung',
    abbr: 'Trung',
    color: '#f59e0b',
    tagline: 'Sửa ngọng phụ âm S/X, TR/CH & dấu thanh giọng Trung',
    icon: 'temple-central',
    iconType: 'MaterialIcons',
    description: 'Khám phá giọng nói đặc trưng vùng đất cố đô và di sản văn hoá.',
    photo: require('../../assets/images/mientrung.png'),
    gradient: ['#f59e0b', '#d97706'],
  },
  SOUTH: {
    viName: 'Miền Nam',
    abbr: 'Nam',
    color: '#10b981',
    tagline: 'Sửa ngọng phụ âm D/GI/R & phụ âm cuối giọng Nam',
    icon: 'temple-south',
    iconType: 'Ionicons',
    description: 'Làm quen với giọng Nam năng động, cởi mở và thân thiện.',
    photo: require('../../assets/images/miennam.png'),
    gradient: ['#10b981', '#059669'],
  },
};

const UNKNOWN_META = {
  key: 'UNKNOWN',
  viName: 'Khám phá',
  abbr: '?',
  color: '#9333ea',
  tagline: 'Mở rộng kiến thức',
  icon: 'globe-outline',
  iconType: 'Ionicons',
  description: 'Khám phá thêm về ngôn ngữ và văn hóa Việt Nam đa dạng.',
  photo: { uri: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80' },
  gradient: ['#9333ea', '#7e22ce'],
};

const SKILL_META: Record<string, any> = {
  LISTENING: { icon: 'headset-outline', color: '#6366f1', bg: '#EEF2FF', label: 'Luyện nghe' },
  SPEAKING: { icon: 'mic-outline', color: '#f59e0b', bg: '#FFFBEB', label: 'Luyện nói' },
  WRITING: { icon: 'create-outline', color: '#10b981', bg: '#ECFDF5', label: 'Luyện viết' },
  READING: { icon: 'book-outline', color: '#ec4899', bg: '#FDF2F8', label: 'Luyện đọc' },
};

const getDialectMeta = (dialect: any) => {
  const name = dialect.name || '';
  const desc = dialect.description || '';
  const combined = (name + desc).toUpperCase();

  if (combined.includes('BẮC') || combined.includes('NORTH')) return { key: 'NORTH', ...DIALECT_META['NORTH'] };
  if (combined.includes('TRUNG') || combined.includes('CENTRAL') || combined.includes('HUẾ') || combined.includes('ĐÀ NẴNG') || combined.includes('HỘI AN')) return { key: 'CENTRAL', ...DIALECT_META['CENTRAL'] };
  if (combined.includes('NAM') || combined.includes('SOUTH')) return { key: 'SOUTH', ...DIALECT_META['SOUTH'] };
  return UNKNOWN_META;
};

const formatQuizName = (name: string) => {
  if (!name) return name;
  return name
    .replace(/\(SPEAKING\)/gi, '(Luyện Nói)')
    .replace(/\(LISTENING\)/gi, '(Luyện Nghe)')
    .replace(/\(WRITING\)/gi, '(Luyện Viết)')
    .replace(/\(READING\)/gi, '(Luyện Đọc)');
};

import { Alert } from 'react-native';

export default function ExploreScreen() {
  const router = useRouter();
  const { user } = useGameStore();
  
  const [step, setStep] = useState<'dialect' | 'chapters' | 'quizzes'>('dialect');
  const [dialects, setDialects] = useState<any[]>([]);
  const [selectedDialect, setSelectedDialect] = useState<any>(null);
  const [chapters, setChapters] = useState<any[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<any>(null);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    streak: 0,
    totalStars: 0,
  });

  useEffect(() => {
    loadDialects();
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const res = await apiService.getMe();
      if (res.success && res.data) {
        setStats({
          streak: res.data.streak ?? res.data.currentStreakDays ?? 0,
          totalStars: res.data.totalStars ?? 0,
        });
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadDialects = async () => {
    setLoading(true);
    try {
      const res = await apiService.getDialects();
      if (res.success && res.data) {
        setDialects(res.data);
      }
    } catch (error) {
      console.error('Error loading dialects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDialect = async (dialect: any) => {
    setSelectedDialect(dialect);
    setLoading(true);
    try {
      const res = await apiService.getLevels(dialect.id);
      if (res.success && res.data) {
        const sorted = [...res.data].sort((a, b) => {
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
        setChapters(sorted);
        setStep('chapters');
      }
    } catch (error) {
      console.error('Error loading chapters:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChapter = async (chapter: any) => {
    setSelectedChapter(chapter);
    setLoading(true);
    try {
      const res = await apiService.getQuizzesByLevel(chapter.id);
      if (res.success && res.data) {
        // The API returns an array directly
        const quizList = Array.isArray(res.data) ? res.data : (res.data.quizzes || []);
        setQuizzes(quizList);
        setStep('quizzes');
      }
    } catch (error) {
      console.error('Error loading quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuiz = (quiz: any) => {
    const qId = quiz.id || quiz.quizId;
    router.push({
      pathname: `/game/${qId}`,
      params: { 
        dialectId: selectedDialect.id, 
        chapterId: selectedChapter.id 
      }
    } as any);
  };

  const goBack = () => {
    if (step === 'quizzes') {
      setStep('chapters');
      setSelectedChapter(null);
      setQuizzes([]);
    } else if (step === 'chapters') {
      setStep('dialect') ;
      setSelectedDialect(null);
      setChapters([]);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable style={styles.appLogo} onPress={() => router.replace('/(tabs)')}>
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
              onPress={() => router.push('/modal')}
            >
              <Avatar uri={user?.avatar} name={user?.username} size={24} borderRadius={6} />
              <View style={styles.profileInfoMini}>
                <Text style={styles.profileNameMini} numberOfLines={1}>{user?.username || 'Người chơi'}</Text>
                <Text style={styles.profileRoleMini}>HỌC VIÊN</Text>
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.contentWrapper}>
          {/* Background Grid */}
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

          {loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <DoodleLoading message="Đang tải dữ liệu..." />
            </View>
          ) : (
            <>
              {/* Header (Breadcrumbs style) */}
              {step !== 'dialect' && (
                <View style={styles.header}>
                  <Pressable onPress={goBack} style={styles.backButton}>
                    <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
                  </Pressable>
                  <View style={styles.headerTitleContainer}>
                    <View style={styles.breadcrumbs}>
                      <Text style={styles.breadcrumbText} onPress={() => { setStep('dialect'); setSelectedDialect(null); }}>VÙNG MIỀN</Text>
                      <DoodleIcon name="chevron-forward" size={10} color={COLORS.textSecondary} />
                      <Text style={styles.breadcrumbText} onPress={step === 'quizzes' ? goBack : undefined}>
                        {selectedDialect ? getDialectMeta(selectedDialect).viName : ''}
                      </Text>
                      {step === 'quizzes' && (
                        <>
                          <DoodleIcon name="chevron-forward" size={10} color={COLORS.textSecondary} />
                          <Text style={[styles.breadcrumbText, { color: COLORS.text }]}>HÀNH TRÌNH</Text>
                        </>
                      )}
                    </View>
                    <Text style={styles.headerTitle} numberOfLines={1}>
                      {step === 'chapters' ? (selectedDialect ? getDialectMeta(selectedDialect).viName : 'Chọn chương') : (selectedChapter?.name || 'Hành trình học')}
                    </Text>
                  </View>
                </View>
              )}

              <ScrollView 
                contentContainerStyle={styles.scrollContent} 
                showsVerticalScrollIndicator={false}
                scrollEnabled={step !== 'quizzes'}
              >
                {step === 'dialect' && (
                  <Animated.View entering={FadeInDown} style={styles.stepContainer}>
                    <View style={styles.heroSection}>
                      <Text style={styles.heroTitle}>CHINH PHỤC <Text style={{ color: COLORS.primary }}>TIẾNG VIỆT</Text></Text>
                      <Text style={styles.heroSubtitle}>Chọn giọng địa phương để bắt đầu hành trình của bạn</Text>
                    </View>

                    <View style={styles.regionGrid}>
                      {dialects.map((dialect, index) => {
                        const meta = getDialectMeta(dialect);
                        return (
                          <Pressable 
                            key={dialect.id} 
                            onPress={() => handleSelectDialect(dialect)}
                            style={styles.regionCard}
                          >
                            <View style={styles.regionCardInner}>
                              <RNImage source={meta.photo} style={styles.regionImage} />
                              <View style={styles.regionOverlay}>
                                <View style={styles.regionTag}>
                                  <Text style={styles.regionTagText}>{meta.tagline}</Text>
                                </View>
                                <View style={styles.regionInfo}>
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.regionName}>{meta.viName}</Text>
                                  </View>
                                  <View style={styles.regionIconContainer}>
                                    {meta.iconType === 'Ionicons' ? (
                                      <DoodleIcon name={meta.icon} size={20} color="white" />
                                    ) : (
                                      <DoodleIcon name={meta.icon} size={20} color="white" />
                                    )}
                                  </View>
                                </View>
                              </View>
                            </View>
                            <View style={styles.regionCardFooter}>
                              <Text style={styles.regionDesc} numberOfLines={2}>{dialect.description || meta.description}</Text>
                              <View style={styles.exploreButton}>
                                <DoodleIcon name="play" size={12} color="white" />
                                <Text style={styles.exploreButtonText}>Khám phá ngay</Text>
                                <DoodleIcon name="chevron-forward" size={12} color="white" />
                              </View>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>


                  </Animated.View>
                )}

                {step === 'chapters' && (
                  <Animated.View entering={FadeIn} style={styles.stepContainer}>
                    <View style={styles.dialectHero}>
                      <RNImage source={getDialectMeta(selectedDialect).photo} style={styles.dialectHeroImage} />
                      <View style={styles.dialectHeroOverlay}>
                         <View style={styles.dialectHeroHeader}>
                            <View style={styles.dialectHeroIcon}>
                              {getDialectMeta(selectedDialect).iconType === 'Ionicons' ? (
                                <DoodleIcon name={getDialectMeta(selectedDialect).icon} size={24} color="white" />
                              ) : (
                                <DoodleIcon name={getDialectMeta(selectedDialect).icon} size={24} color="white" />
                              )}
                            </View>
                            <View>
                              <Text style={styles.dialectHeroName}>{getDialectMeta(selectedDialect).viName}</Text>
                              <Text style={styles.dialectHeroTagline}>{getDialectMeta(selectedDialect).tagline}</Text>
                            </View>
                         </View>
                         <View style={styles.chapterCountBadge}>
                            <Text style={styles.chapterCountText}>{chapters.length} Chương</Text>
                         </View>
                      </View>
                    </View>

                    <View style={styles.chapterList}>
                      {chapters.map((chapter, index) => {
                        const isLocked = chapter.isLocked;
                        const isCompleted = chapter.isCompleted;
                        const stars = chapter.starsEarned || 0;
                        
                        return (
                          <Pressable 
                            key={chapter.id} 
                            disabled={isLocked}
                            onPress={() => handleSelectChapter(chapter)}
                            style={[styles.chapterCard, isLocked && styles.chapterCardLocked]}
                          >
                            <View style={styles.chapterCardMain}>
                              <View style={[styles.chapterNumberContainer, isLocked ? styles.chapterNumberLocked : styles.chapterNumberActive]}>
                                {isLocked ? (
                                  <DoodleIcon name="lock-closed" size={18} color="white" />
                                ) : (
                                  <Text style={styles.chapterNumberText}>{index + 1}</Text>
                                )}
                              </View>

                              <View style={styles.chapterInfo}>
                                <View style={styles.chapterHeader}>
                                  <View style={styles.chapterTag}>
                                    <Text style={styles.chapterTagText}>CHƯƠNG {index + 1}</Text>
                                  </View>
                                  {isCompleted && !isLocked && (
                                    <View style={styles.completedTag}>
                                      <Text style={styles.completedTagText}>✓ HOÀN THÀNH</Text>
                                    </View>
                                  )}
                                </View>
                                <Text style={[styles.chapterTitle, isLocked && { color: '#9CA3AF' }]} numberOfLines={1}>{chapter.name}</Text>
                                <Text style={styles.chapterDesc} numberOfLines={1}>
                                  {isLocked ? 'Hoàn thành bài học trước để mở khóa' : (chapter.description || `Khám phá giọng ${selectedDialect.name}`)}
                                </Text>
                              </View>

                              <View style={styles.chapterActions}>
                                 {isCompleted && stars > 0 && !isLocked && (
                                   <View style={styles.starRow}>
                                     {[...Array(3)].map((_, i) => (
                                       <DoodleIcon 
                                         key={i} 
                                         name={i < stars ? "star" : "star-outline"} 
                                         size={10} 
                                         color={i < stars ? "#F59E0B" : "#D1D5DB"} 
                                       />
                                     ))}
                                   </View>
                                 )}
                                 <View style={[styles.nextButton, isLocked ? styles.nextButtonLocked : styles.nextButtonActive]}>
                                   <DoodleIcon name={isLocked ? "lock-closed" : "chevron-forward"} size={16} color={isLocked ? "#9CA3AF" : COLORS.text} />
                                 </View>
                              </View>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </Animated.View>
                )}

                {step === 'quizzes' && (
                  <Animated.View entering={FadeIn} style={styles.stepContainer}>
                     <View style={styles.roadmapHeaderCard}>
                        <RNImage source={getDialectMeta(selectedDialect).photo} style={styles.roadmapHeaderImage} />
                        <View style={styles.roadmapHeaderContent}>
                          <View style={styles.roadmapHeaderBadge}>
                            <Text style={styles.roadmapHeaderBadgeText}>LỘ TRÌNH HỌC TẬP</Text>
                          </View>
                          <Text style={styles.roadmapHeaderTitle}>Hành Trình {getDialectMeta(selectedDialect).viName}</Text>
                          <Text style={styles.roadmapHeaderDesc}>
                            {selectedChapter.description || 'Chinh phục từng thử thách để làm chủ giọng nói địa phương đặc trưng.'}
                          </Text>
                        </View>
                     </View>

                      <ScrollView 
                        horizontal 
                        showsHorizontalScrollIndicator={false} 
                        style={styles.roadmapScroll}
                        contentContainerStyle={{ width: quizzes.length * 200 + 200 }}
                      >
                        <View style={[styles.roadmapPathContainer, { width: quizzes.length * 200 + 200 }]}>
                         {/* Road Path SVG (Simplified) */}
                         <Svg width={quizzes.length * 200 + 200} height={300} style={StyleSheet.absoluteFill}>
                           {quizzes.map((quiz, i) => {
                             if (i === 0) return null;
                             const prevX = (i - 1) * 200 + 100;
                             const prevY = ((i - 1) % 2 === 0 ? 150 : ((i - 1) % 4 === 1 ? 75 : 225));
                             const currX = i * 200 + 100;
                             const currY = (i % 2 === 0 ? 150 : (i % 4 === 1 ? 75 : 225));
                             
                             const controlX1 = prevX + 100;
                             const controlY1 = prevY;
                             const controlX2 = currX - 100;
                             const controlY2 = currY;

                             return (
                               <Path 
                                 key={i}
                                 d={`M ${prevX} ${prevY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${currX} ${currY}`}
                                 fill="none"
                                 stroke={quiz.completed ? COLORS.primary : '#E5E7EB'}
                                 strokeWidth={6}
                                 strokeDasharray="1, 10"
                                 strokeLinecap="round"
                               />
                             );
                           })}
                         </Svg>

                         {quizzes.map((quiz, i) => {
                           const posX = i * 200 + 100;
                           const posY = (i % 2 === 0 ? 150 : (i % 4 === 1 ? 75 : 225));
                           const skill = SKILL_META[quiz.skillType] || SKILL_META.READING;
                           
                           // Determine state
                           let state: 'completed' | 'active' | 'locked' = 'locked';
                           if (quiz.completed) {
                             state = 'completed';
                           } else if (i === 0) {
                             state = 'active';
                           } else {
                             const prev = quizzes[i - 1];
                             if (prev.completed && (prev.starsEarned ?? 0) >= 2) {
                               state = 'active';
                             }
                           }

                           return (
                             <View 
                               key={quiz.id || quiz.quizId || i} 
                               style={[
                                 styles.nodeContainer, 
                                 { left: posX - 90, top: posY - 50 }
                               ]}
                             >
                               <Pressable 
                                 disabled={state === 'locked'}
                                 onPress={() => handleStartQuiz(quiz)}
                                 style={[
                                   styles.nodeCircle,
                                   state === 'completed' && styles.nodeCompleted,
                                   state === 'active' && styles.nodeActive,
                                   state === 'locked' && styles.nodeLocked,
                                 ]}
                               >
                                 {state === 'locked' ? (
                                   <DoodleIcon name="lock-closed" size={20} color="#9CA3AF" />
                                 ) : (
                                   <View style={[styles.skillIconContainer, { backgroundColor: state === 'active' ? 'rgba(255,255,255,0.2)' : skill.bg }]}>
                                     <DoodleIcon name={skill.icon} size={24} color={state === 'active' ? 'white' : skill.color} />
                                   </View>
                                 )}
                                 
                                 {state === 'completed' && (
                                   <View style={styles.completedBadge}>
                                     <DoodleIcon name="checkmark-circle" size={14} color="white" />
                                   </View>
                                 )}
                               </Pressable>
                               <Text style={[styles.nodeTitle, state === 'locked' && { color: '#D1D5DB' }]}>{formatQuizName(quiz.name || quiz.quizName || `Bài ${i + 1}`)}</Text>
                               {state !== 'locked' && (
                                 <View style={styles.skillTag}>
                                   <Text style={[styles.skillTagText, { color: state === 'active' ? COLORS.primary : '#9CA3AF' }]}>{skill.label}</Text>
                                 </View>
                               )}
                             </View>
                           );
                         })}
                       </View>
                     </ScrollView>
                  </Animated.View>
                )}
              </ScrollView>
            </>
          )}

          <BottomNav activeTab="journey" />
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  headerTitleContainer: {
    flex: 1,
  },
  breadcrumbs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  breadcrumbText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  stepContainer: {
    flex: 1,
  },
  heroSection: {
    padding: 24,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  heroSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  regionGrid: {
    paddingHorizontal: 20,
    gap: 20,
  },
  regionCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    overflow: 'hidden',
  },
  regionCardInner: {
    height: 180,
    position: 'relative',
  },
  regionImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  regionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 16,
    justifyContent: 'space-between',
  },
  regionTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  regionTagText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  regionInfo: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  regionName: {
    color: 'white',
    fontSize: 32,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  regionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  regionCardFooter: {
    padding: 16,
    gap: 12,
  },
  regionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '700',
    lineHeight: 18,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 8,
  },
  exploreButtonText: {
    color: 'white',
    fontWeight: '900',
    fontSize: 14,
  },
  mapContainer: {
    marginTop: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  mapImage: {
    width: width * 0.8,
    height: 400,
    opacity: 0.1,
  },
  dialectHero: {
    height: 200,
    margin: 20,
    borderRadius: 32,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    overflow: 'hidden',
  },
  dialectHeroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  dialectHeroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 24,
    justifyContent: 'space-between',
    flexDirection: 'row',
    alignItems: 'center',
  },
  dialectHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  dialectHeroIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  dialectHeroName: {
    color: 'white',
    fontSize: 24,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  dialectHeroTagline: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  chapterCountBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  chapterCountText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.text,
  },
  chapterList: {
    paddingHorizontal: 20,
    gap: 16,
  },
  chapterCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  chapterCardLocked: {
    opacity: 0.6,
    backgroundColor: '#F3F4F6',
  },
  chapterCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  chapterNumberContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  chapterNumberActive: {
    backgroundColor: COLORS.primary,
  },
  chapterNumberLocked: {
    backgroundColor: '#9CA3AF',
  },
  chapterNumberText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
  },
  chapterInfo: {
    flex: 1,
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  chapterTag: {
    backgroundColor: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chapterTagText: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.text,
  },
  completedTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#16A34A',
  },
  completedTagText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#16A34A',
  },
  chapterTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  chapterDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '700',
    marginTop: 2,
  },
  chapterActions: {
    alignItems: 'center',
    gap: 8,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  nextButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  nextButtonActive: {
    backgroundColor: '#7DD3FC',
  },
  nextButtonLocked: {
    backgroundColor: '#F3F4F6',
    shadowOpacity: 0,
  },
  roadmapHeaderCard: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 32,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  roadmapHeaderImage: {
    width: 100,
    height: 100,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  roadmapHeaderContent: {
    flex: 1,
  },
  roadmapHeaderBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 8,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  roadmapHeaderBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1,
  },
  roadmapHeaderTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 4,
  },
  roadmapHeaderDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '700',
    lineHeight: 18,
  },
  roadmapScroll: {
    marginTop: 20,
  },
  roadmapPathContainer: {
    height: 350,
    paddingHorizontal: 100,
  },
  nodeContainer: {
    position: 'absolute',
    alignItems: 'center',
    width: 180,
  },
  nodeCircle: {
    width: 72,
    height: 72,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  nodeCompleted: {
    backgroundColor: 'white',
  },
  nodeActive: {
    backgroundColor: COLORS.primary,
    shadowOffset: { width: 6, height: 6 },
  },
  nodeLocked: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  skillIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#16A34A',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  nodeTitle: {
    marginTop: 16,
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    maxWidth: 120,
  },
  skillTag: {
    marginTop: 4,
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  skillTagText: {
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  // Added Styles for Header and Footer consistency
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
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
    zIndex: 100,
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
});
