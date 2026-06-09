import { StyleSheet, View, Text, ScrollView, Platform, Pressable, ActivityIndicator, Image } from 'react-native';
import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import { useGameStore } from '@/store/useGameStore';
import { COLORS } from '@/utils/constants';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { useEffect, useState } from 'react';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { formatAudioUri } from '@/services/audio';
import BottomNav from '@/components/ui/BottomNav';
import ChatModal from '@/components/ui/ChatModal';


export default function MailboxScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [activeChatTeacher, setActiveChatTeacher] = useState<any>(null);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'GENERAL' | 'DETAIL'>('ALL');

  const filteredFeedbacks = feedbacks.filter((item) => {
    const isDetailFeedback = !!item.attemptId;
    if (activeFilter === 'GENERAL') return !isDetailFeedback;
    if (activeFilter === 'DETAIL') return isDetailFeedback;
    return true;
  });

  const playSound = async (url: string, id: string) => {
    try {
      if (sound) {
        await sound.unloadAsync();
      }

      setPlayingId(id);
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });
      const uri = formatAudioUri(url);
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );
      setSound(newSound);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
        }
      });
    } catch (error) {
      console.error('Error playing sound:', error);
      setPlayingId(null);
    }
  };

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  useEffect(() => {
    fetchMailbox();
  }, []);

  const fetchMailbox = async () => {
    setLoading(true);
    try {
      const res = await apiService.getMailbox();
      if (res.success && res.data) {
        setFeedbacks(res.data);
      }
    } catch (error) {
      console.error('Error fetching mailbox:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderFeedbackCard = (item: any, index: number) => {
    if (!item) return null;
    const isDetailFeedback = !!item.attemptId;
    let dateStr = '...';
    try {
      if (item.createdAt) {
        dateStr = new Date(item.createdAt).toLocaleDateString('vi-VN');
      }
    } catch (e) {}

    const initial = (item.educatorName || 'G').charAt(0).toUpperCase();
    return (
      <Card variant="doodle" key={item.id || index} style={styles.feedbackCard}>
        <View style={styles.cardHeader}>
          <View style={styles.educatorInfo}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatarAccent} />
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
            </View>
            <View>
              <Text style={styles.educatorName}>{item.educatorName || 'Giáo viên SpeakVN'}</Text>
              <Text style={styles.educatorRole}>GIÁO VIÊN</Text>
            </View>
          </View>
          {item.priority === 'HIGH' && (
            <View style={[styles.priorityBadge, { borderColor: '#EF4444' }]}>
              <View style={[styles.priorityDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.priorityText}>QUAN TRỌNG</Text>
            </View>
          )}
        </View>

        <View style={styles.metaRow}>
          <View style={styles.dateBadge}>
            <DoodleIcon name="time-outline" size={12} color={COLORS.textSecondary} />
            <Text style={styles.dateText}>{dateStr}</Text>
          </View>
          <View style={[styles.typeBadge, { backgroundColor: isDetailFeedback ? '#FFEDD5' : '#DBEAFE' }]}>
            <Text style={[styles.typeText, { color: isDetailFeedback ? '#D97706' : '#2563EB' }]}>
              {isDetailFeedback ? 'CHI TIẾT BÀI TẬP' : 'NHẬN XÉT TỔNG QUAN'}
            </Text>
          </View>
        </View>

        <View style={styles.commentContainer}>
          <View style={styles.commentLine} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 9, fontWeight: '900', color: COLORS.textSecondary, marginBottom: 4, letterSpacing: 0.5 }}>NHẬN XÉT TỪ GIÁO VIÊN</Text>
            <Text style={styles.commentText} numberOfLines={3}>"{item.comment}"</Text>
          </View>
        </View>

        {isDetailFeedback && (
          <View style={styles.exerciseDetail}>
            <View style={styles.exerciseRow}>
              <View style={{ flex: 1 }}>
                <View style={{ marginBottom: 8 }}>
                  <Text style={styles.detailLabel}>CÂU MẪU</Text>
                  <Text style={styles.targetText} numberOfLines={2}>"{item.targetText}"</Text>
                </View>
                {item.asrTranscription && (
                  <View>
                    <Text style={styles.detailLabel}>CÂU BẠN NÓI</Text>
                    <Text style={styles.asrText} numberOfLines={2}>"{item.asrTranscription}"</Text>
                  </View>
                )}
              </View>
              <View style={styles.scoreContainer}>
                <Text style={styles.scoreValue}>{item.groqScore || 0}<Text style={styles.scoreMax}>/100</Text></Text>
                <View style={styles.scoreBarBg}>
                  <View style={[styles.scoreBarFill, { width: `${item.groqScore || 0}%` }]} />
                </View>
              </View>
            </View>

            {item.audioUrl && (
              <Pressable 
                style={styles.audioRow} 
                onPress={() => playSound(item.audioUrl, item.id)}
              >
                <View style={styles.audioIconContainer}>
                  <DoodleIcon 
                    name={playingId === item.id ? "pause" : "play"} 
                    size={20} 
                    color="#F59E0B" 
                  />
                </View>
                <Text style={styles.audioText}>
                  {playingId === item.id ? "Đang phát nhận xét..." : "Nghe lại phản hồi"}
                </Text>
                <View style={styles.audioWaveform}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <View 
                      key={i} 
                      style={[
                        styles.waveBar, 
                        { height: playingId === item.id ? 8 + Math.random() * 12 : 8 }
                      ]} 
                    />
                  ))}
                </View>
              </Pressable>
            )}

            {item.groqFeedback && (
              <View style={styles.aiFeedback}>
                <View style={styles.aiBadge}>
                  <Text style={styles.aiBadgeText}>AI PHÂN TÍCH LỖI</Text>
                </View>
                <Text style={styles.aiText} numberOfLines={2}>{item.groqFeedback}</Text>
              </View>
            )}
          </View>
        )}

        <Button 
          variant="outline" 
          title="Trò chuyện với giáo viên" 
          onPress={() => {
            if (item.educatorId) {
              setActiveChatTeacher({
                userId: item.educatorId,
                fullName: item.educatorName || 'Giáo viên',
              });
              setChatModalVisible(true);
            }
          }} 
          style={styles.chatButton}
          textStyle={{ fontSize: 12 }}
        />
      </Card>
    );
  };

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
          <Pressable style={styles.appLogo} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.logoText}>speakvn</Text>
          </Pressable>
        </View>

        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <DoodleIcon name="mail" size={32} color="white" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Hộp thư</Text>
              <Text style={styles.headerSubtitle}>Phản hồi cá nhân hóa từ giáo viên</Text>
            </View>
          </View>
          <View style={styles.statsBadge}>
            <Text style={styles.statsLabel}>TỔNG PHẢN HỒI</Text>
            <Text style={styles.statsValue}>{feedbacks.length}</Text>
          </View>
        </View>

        <View style={styles.filterContainer}>
          <Pressable 
            onPress={() => setActiveFilter('ALL')}
            style={[styles.filterBtn, activeFilter === 'ALL' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterBtnText, activeFilter === 'ALL' && styles.filterBtnTextActive]}>Tất cả</Text>
          </Pressable>
          <Pressable 
            onPress={() => setActiveFilter('GENERAL')}
            style={[styles.filterBtn, activeFilter === 'GENERAL' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterBtnText, activeFilter === 'GENERAL' && styles.filterBtnTextActive]}>Tổng quan</Text>
          </Pressable>
          <Pressable 
            onPress={() => setActiveFilter('DETAIL')}
            style={[styles.filterBtn, activeFilter === 'DETAIL' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterBtnText, activeFilter === 'DETAIL' && styles.filterBtnTextActive]}>Chi tiết bài tập</Text>
          </Pressable>
        </View>

        <View style={styles.contentWrapper}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {loading ? (
              <DoodleLoading message="Đang tải hộp thư..." />
            ) : filteredFeedbacks.length > 0 ? (
              filteredFeedbacks.map((item, index) => renderFeedbackCard(item, index))
            ) : feedbacks.length > 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconContainer}>
                  <DoodleIcon name="mail-open-outline" size={64} color={COLORS.border} opacity={0.3} />
                </View>
                <Text style={styles.emptyTitle}>Không tìm thấy</Text>
                <Text style={styles.emptySubtitle}>
                  Không có nhận xét nào phù hợp với bộ lọc đã chọn.
                </Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconContainer}>
                  <DoodleIcon name="mail-open-outline" size={64} color={COLORS.border} opacity={0.3} />
                </View>
                <Text style={styles.emptyTitle}>Hộp thư đang trống</Text>
                <Text style={styles.emptySubtitle}>
                  Tiếp tục luyện tập để nhận được những nhận xét từ giáo viên nhé!
                </Text>
                <Button 
                  variant="primary" 
                  title="Đi đến Lộ trình" 
                  onPress={() => router.push('/(tabs)/explore')}
                  style={styles.emptyButton}
                />
              </View>
            )}
          </ScrollView>

          <BottomNav activeTab="mailbox" />
        </View>

        {activeChatTeacher && (
          <ChatModal 
            visible={chatModalVisible} 
            friend={activeChatTeacher} 
            onClose={() => {
              setChatModalVisible(false);
              setTimeout(() => setActiveChatTeacher(null), 300);
            }} 
          />
        )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 10,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statsBadge: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  statsLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  statsValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  contentWrapper: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  feedbackCard: {
    padding: 20,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  educatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarContainer: {
    width: 36,
    height: 36,
    position: 'relative',
  },
  avatarAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    transform: [{ rotate: '6deg' }],
  },
  avatar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  educatorName: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  educatorRole: {
    fontSize: 7,
    fontWeight: '900',
    color: COLORS.primary,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 4,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  dateText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  typeBadge: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  typeText: {
    fontSize: 9,
    fontWeight: '900',
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  commentLine: {
    width: 3,
    backgroundColor: '#7DD3FC',
    borderRadius: 2,
    marginRight: 10,
  },
  commentText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  exerciseDetail: {
    backgroundColor: '#FFFAF2',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 12,
  },
  exerciseRow: {
    flexDirection: 'row',
    gap: 12,
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#94A3B8',
    letterSpacing: 1,
    marginBottom: 4,
  },
  targetText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  asrText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  scoreContainer: {
    width: 80,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 6,
    alignItems: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  scoreValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  scoreMax: {
    fontSize: 10,
    color: '#CBD5E1',
  },
  scoreBarBg: {
    width: '100%',
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  aiFeedback: {
    marginTop: 16,
    backgroundColor: '#FEFCE8',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 12,
    position: 'relative',
    paddingTop: 20,
  },
  aiBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#FACC15',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderColor: COLORS.border,
    borderBottomRightRadius: 10,
  },
  aiBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.text,
  },
  aiText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#713F12',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.1,
    elevation: 2,
  },
  audioIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  audioText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  audioWaveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  waveBar: {
    width: 3,
    backgroundColor: '#F59E0B',
    borderRadius: 1.5,
  },
  chatButton: {
    height: 38,
  },
  emptyContainer: {
    marginTop: 60,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 40,
    backgroundColor: 'white',
    borderWidth: 3,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: COLORS.border,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  emptyButton: {
    width: '100%',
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
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  filterBtn: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
  },
  filterBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  filterBtnTextActive: {
    color: 'white',
  },
});
