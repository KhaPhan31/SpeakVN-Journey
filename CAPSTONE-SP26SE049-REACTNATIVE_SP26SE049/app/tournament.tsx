import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  Alert, ActivityIndicator, RefreshControl, Modal, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { Audio } from 'expo-av';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { useGameStore } from '@/store/useGameStore';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { Avatar } from '@/components/ui/Avatar';
import { formatAudioUri } from '@/services/audio';

const { width } = Dimensions.get('window');

// Region customized colors for themes
const REGION_THEMES: Record<string, { tint: string; bg: string; text: string }> = {
  BAC: { tint: '#818CF8', bg: '#EEF2FF', text: '#4338CA' },
  TRUNG: { tint: '#F59E0B', bg: '#FEF3C7', text: '#B45309' },
  NAM: { tint: '#10B981', bg: '#ECFDF5', text: '#047857' }
};

interface TournamentChallenge {
  id: string;
  region: string;
  contentText: string;
  userHighScore?: number;
}

interface TournamentDetails {
  id: string;
  name: string;
  description?: string;
  endsAt: string;
  challenges: TournamentChallenge[];
  userProgress?: {
    challengesCompleted: number;
    totalXp: number;
    averageScore: number;
  };
}

interface LeaderboardEntry {
  accountId: string;
  fullName: string;
  avatarUrl?: string;
  avatar_url?: string;
  rankPosition: number;
  totalXp: number;
  challengesCompleted: number;
}

interface WinnerEntry {
  email: string;
  fullName: string;
  avatarUrl?: string;
  avatar_url?: string;
  rankPosition: number;
  totalXp: number;
}

interface TournamentHistoryItem {
  id: string;
  name: string;
  endsAt: string;
  winners: WinnerEntry[];
}

export default function TournamentScreen() {
  const router = useRouter();
  const { user } = useGameStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // Data States
  const [tournament, setTournament] = useState<TournamentDetails | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [history, setHistory] = useState<TournamentHistoryItem[]>([]);

  // Tab State: 'CHALLENGES' | 'LEADERBOARD' | 'HISTORY'
  const [activeTab, setActiveTab] = useState<'CHALLENGES' | 'LEADERBOARD' | 'HISTORY'>('CHALLENGES');

  // Countdown Timer
  const [timeLeftStr, setTimeLeftStr] = useState<string>('');

  // Audio / Recording States
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playingTTS, setPlayingTTS] = useState(false);

  // Active challenge state for practice modal
  const [activeChallenge, setActiveChallenge] = useState<TournamentChallenge | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Evaluation Result States
  const [aiResult, setAiResult] = useState<{
    score: number;
    isCorrect: boolean;
    transcription: string;
    feedback: string;
    wordDetails?: any[];
  } | null>(null);
  const [submitStatus, setSubmitStatus] = useState<{
    updated: boolean;
    finalScore: number;
    previousHighScore: number;
  } | null>(null);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(false);
    try {
      const [resT, resL, resH] = await Promise.all([
        apiService.getActiveTournament(),
        apiService.getActiveTournamentLeaderboard(),
        apiService.getTournamentHistory()
      ]);

      if (resT.success && resT.data) {
        setTournament(resT.data);
      } else {
        setError(true);
      }

      if (resL.success && resL.data) {
        setLeaderboard(Array.isArray(resL.data) ? resL.data : []);
      }

      if (resH.success && resH.data) {
        setHistory(Array.isArray(resH.data) ? resH.data : []);
      }
    } catch (err) {
      console.error('[TournamentScreen] Failed to fetch data:', err);
      setError(true);
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  // Timer countdown logic
  useEffect(() => {
    if (!tournament?.endsAt) return;

    const calculateTime = () => {
      const difference = +new Date(tournament.endsAt) - +new Date();
      if (difference <= 0) {
        setTimeLeftStr('Đã kết thúc');
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);

      let res = '';
      if (days > 0) res += `${days} ngày `;
      res += `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      setTimeLeftStr(res);
    };

    calculateTime();
    const timerId = setInterval(calculateTime, 1000);
    return () => clearInterval(timerId);
  }, [tournament?.endsAt]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  // TTS implementation
  const playTTS = async (text: string, region: string) => {
    setPlayingTTS(true);
    try {
      if (sound) {
        await sound.unloadAsync();
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });

      // Auto-select standard regional voice
      const voice = region === 'BAC' ? 'banmai' : region === 'NAM' ? 'linhsan' : 'myan';

      const res = await apiService.getTTS(text, voice);
      if (res.success && res.data?.async) {
        const uri = formatAudioUri(res.data.async);
        const { sound: newSound } = await Audio.Sound.createAsync({ uri });
        setSound(newSound);
        await newSound.playAsync();
      } else {
        Alert.alert('Thông báo', 'Không tìm thấy tệp phát âm mẫu.');
      }
    } catch (err) {
      console.error('[TournamentScreen] TTS failed:', err);
    } finally {
      setPlayingTTS(false);
    }
  };

  // Recording methods
  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
      setRecordedUri(null);
      setAiResult(null);
      setSubmitStatus(null);
    } catch {
      Alert.alert('Lỗi', 'Không thể truy cập microphone.');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (uri) {
        setRecordedUri(uri);
        handleEvaluate(uri);
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể lưu ghi âm.');
    }
  };

  const handleEvaluate = async (uri: string) => {
    if (!activeChallenge) return;
    setIsAnalyzing(true);
    setAiResult(null);
    setSubmitStatus(null);

    try {
      // 1. Call evaluate pronunciation on backend
      const res = await apiService.analyzePronunciation(
        uri,
        activeChallenge.contentText,
        activeChallenge.region
      );

      if (res.success && res.data) {
        const d = res.data;
        const accuracy = d.azureAccuracy || d.score || d.accuracy || 0;
        const isCorrect = d.isCorrect ?? (accuracy >= 60);

        const feedbackText = d.feedback || d.suggestion || d.errorDetail || d.reply || 'Phát âm tương đối tốt!';
        const transcriptionText = d.azureTranscript || d.transcription || '';
        const wordDetails = d.word_details || d.wordDetails || [];

        // Save AI Result locally
        setAiResult({
          score: accuracy,
          isCorrect,
          transcription: transcriptionText || '(Không nhận dạng được âm thanh)',
          feedback: feedbackText,
          wordDetails
        });

        // 2. Submit score to Tournament
        const submitRes = await apiService.submitTournamentScore(activeChallenge.id, accuracy);

        if (submitRes.success && submitRes.data) {
          const sData = submitRes.data;
          const isUpdated = !!sData.updated;
          const prevHighScore = sData.previousHighScore ?? 0;

          setSubmitStatus({
            updated: isUpdated,
            finalScore: accuracy,
            previousHighScore: prevHighScore
          });

          // Update active challenge high score locally so UI reflects it immediately
          setActiveChallenge(prev => prev ? {
            ...prev,
            userHighScore: Math.max(prev.userHighScore ?? 0, accuracy)
          } : null);

          // Update parent tournament details locally
          setTournament(prev => {
            if (!prev) return prev;
            const updatedChallenges = prev.challenges?.map(c => {
              if (c.id === activeChallenge.id) {
                return { ...c, userHighScore: Math.max(c.userHighScore ?? 0, accuracy) };
              }
              return c;
            });
            const wasCompleted = (activeChallenge.userHighScore ?? 0) > 0;
            const isNowCompleted = Math.max(activeChallenge.userHighScore ?? 0, accuracy) > 0;
            const newlyCompletedCount = (!wasCompleted && isNowCompleted) ? 1 : 0;

            const updatedProgress = prev.userProgress ? {
              ...prev.userProgress,
              challengesCompleted: (prev.userProgress.challengesCompleted ?? 0) + newlyCompletedCount,
              totalXp: isUpdated ? (prev.userProgress.totalXp - prevHighScore + accuracy) : prev.userProgress.totalXp
            } : prev.userProgress;

            return {
              ...prev,
              challenges: updatedChallenges,
              userProgress: updatedProgress
            };
          });

          // Refresh data silently to sync other states (leaderboard)
          loadData(true);
        } else {
          throw new Error(submitRes.error || 'Lỗi ghi nhận điểm số giải đấu.');
        }

      } else {
        throw new Error(res.error || 'AI phân tích giọng nói thất bại.');
      }
    } catch (err: any) {
      console.error('[TournamentScreen] Evaluation error:', err);
      Alert.alert('Thất bại', err?.message || 'Đã xảy ra lỗi khi chấm điểm.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startPractice = (challenge: TournamentChallenge) => {
    setActiveChallenge(challenge);
    setAiResult(null);
    setSubmitStatus(null);
    setRecordedUri(null);
    setIsRecording(false);
    setIsModalOpen(true);
  };

  // Rendering Helper for Podium
  const renderPodium = () => {
    const top3 = leaderboard.slice(0, 3);
    const orderedTop3 = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;

    if (top3.length === 0) return null;

    return (
      <View style={s.podiumSection}>
        <View style={s.podiumHeader}>
          <Text style={s.podiumTitle}>🏆 BẢNG VINH DANH</Text>
        </View>
        <View style={s.podiumContainer}>
          {orderedTop3.map((e) => {
            const rank = e.rankPosition;
            const isMe = e.accountId === user?.id;

            const podConfig = rank === 1
              ? { bg: '#FEFCE8', borderColor: '#F59E0B', height: 85, size: 56, crown: '👑', textStyle: { color: '#B45309' } }
              : rank === 2
                ? { bg: '#F8FAFC', borderColor: '#94A3B8', height: 65, size: 48, crown: '🥈', textStyle: { color: '#475569' } }
                : { bg: '#FFF7ED', borderColor: '#FB923C', height: 50, size: 44, crown: '🥉', textStyle: { color: '#C2410C' } };

            return (
              <View key={e.accountId} style={s.podiumItem}>
                <Text style={s.podiumCrown}>{podConfig.crown}</Text>
                <Avatar
                  uri={e.avatarUrl || e.avatar_url}
                  name={e.fullName}
                  size={podConfig.size}
                  borderRadius={podConfig.size / 2}
                  style={[
                    s.podiumAvatar,
                    { borderColor: podConfig.borderColor },
                    isMe && { borderColor: COLORS.primary, borderWidth: 3 }
                  ]}
                />
                <Text style={s.podiumName} numberOfLines={1}>{e.fullName || 'Học viên'}</Text>
                <View style={[s.podiumPedestal, {
                  height: podConfig.height,
                  backgroundColor: podConfig.bg,
                  borderColor: podConfig.borderColor,
                }]}>
                  <Text style={[s.podiumRank, podConfig.textStyle]}>#{rank}</Text>
                  <Text style={s.podiumScoreText}>{e.totalXp} XP</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={s.centerContainer}>
        <DoodleLoading message="Đang kết nối cổng thi đấu..." />
      </View>
    );
  }

  if (error || !tournament) {
    return (
      <View style={s.centerContainer}>
        <Text style={{ fontSize: 60, marginBottom: 16 }}>🏜️</Text>
        <Text style={s.errorTitle}>Ối! Có lỗi rồi</Text>
        <Text style={s.errorDesc}>Không thể kết nối tới máy chủ giải đấu lúc này.</Text>
        <Pressable onPress={() => loadData()} style={s.retryBtn}>
          <Text style={s.retryBtnText}>Thử lại ngay</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        {/* Background grid */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1f2937" strokeWidth="0.5" opacity="0.08" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#grid)" />
          </Svg>
        </View>

        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color="#1f2937" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle} numberOfLines={1}>{tournament.name}</Text>
            <Text style={s.headerSub}>GIẢI ĐẤU PHÁT ÂM TUẦN</Text>
          </View>
          <Pressable onPress={() => loadData(true)} style={s.refreshBtn}>
            <DoodleIcon name="refresh" size={18} color="#1f2937" />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        >
          {/* Tournament Billboard Banner */}
          <View style={s.billboardCard}>
            <View style={s.billboardTop}>
              <View style={s.tagContainer}>
                <Text style={s.tagText}>GIẢI ĐẤU CHÍNH THỨC</Text>
              </View>
              <Text style={s.billboardDesc}>
                {tournament.description || `Hoàn thành 10 thử thách phát âm chuẩn để tích lũy điểm và vinh danh.`}
              </Text>
            </View>

            {/* Countdown timer */}
            <View style={s.timerCard}>
              <DoodleIcon name="time" size={24} color="#e11d48" style={s.timerIcon} />
              <View>
                <Text style={s.timerLabel}>THỜI GIAN CÒN LẠI</Text>
                <Text style={s.timerValue}>{timeLeftStr || '00:00:00'}</Text>
              </View>
            </View>
          </View>

          {/* Neo Tabs Switcher */}
          <View style={s.tabsContainer}>
            <Pressable
              onPress={() => setActiveTab('CHALLENGES')}
              style={[s.tabButton, activeTab === 'CHALLENGES' && s.tabButtonActive]}
            >
              <DoodleIcon name="list" size={16} color={activeTab === 'CHALLENGES' ? 'white' : '#64748B'} />
              <Text style={[s.tabButtonText, activeTab === 'CHALLENGES' && s.tabButtonTextActive]}>Thử thách</Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('LEADERBOARD')}
              style={[s.tabButton, activeTab === 'LEADERBOARD' && s.tabButtonActive]}
            >
              <DoodleIcon name="trophy" size={15} color={activeTab === 'LEADERBOARD' ? 'white' : '#64748B'} />
              <Text style={[s.tabButtonText, activeTab === 'LEADERBOARD' && s.tabButtonTextActive]}>Bảng điểm</Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('HISTORY')}
              style={[s.tabButton, activeTab === 'HISTORY' && s.tabButtonActive]}
            >
              <DoodleIcon name="time-outline" size={16} color={activeTab === 'HISTORY' ? 'white' : '#64748B'} />
              <Text style={[s.tabButtonText, activeTab === 'HISTORY' && s.tabButtonTextActive]}>Lịch sử</Text>
            </Pressable>
          </View>

          {/* TAB CONTENT: CHALLENGES */}
          {activeTab === 'CHALLENGES' && (
            <View style={{ gap: 16 }}>
              {/* User Progress Stats Card */}
              <View style={s.statsCard}>
                <Text style={s.statsCardTitle}>ĐIỂM SỐ CỦA BẠN</Text>
                <View style={s.statsGrid}>
                  <View style={s.statItem}>
                    <Text style={s.statLabelText}>HOÀN THÀNH</Text>
                    <Text style={s.statValText}>{tournament.userProgress?.challengesCompleted ?? 0}/10 câu</Text>
                  </View>
                  <View style={s.statItem}>
                    <Text style={s.statLabelText}>TỔNG ĐIỂM TUẦN</Text>
                    <Text style={s.statValText}>{tournament.userProgress?.totalXp ?? 0} XP</Text>
                  </View>
                  <View style={s.statItem}>
                    <Text style={s.statLabelText}>ĐỘ CHÍNH XÁC</Text>
                    <Text style={s.statValText}>
                      {tournament.userProgress?.averageScore ? Math.round(Number(tournament.userProgress.averageScore)) : 0}%
                    </Text>
                  </View>
                </View>
              </View>

              {/* Challenges list */}
              <View style={{ gap: 12 }}>
                <Text style={s.sectionHeaderTitle}>Danh sách thử thách phát âm</Text>
                {tournament.challenges?.map((c, idx) => {
                  const theme = REGION_THEMES[c.region] ?? REGION_THEMES.BAC;
                  const score = c.userHighScore ?? 0;
                  const isCompleted = score > 0;

                  return (
                    <View key={c.id} style={[s.challengeRow, isCompleted && s.challengeRowDone]}>
                      <View style={s.challengeIndexBox}>
                        <Text style={s.challengeIndexText}>{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
                          <View style={[s.dialectTag, { backgroundColor: theme.bg, borderColor: '#1f2937' }]}>
                            <Text style={[s.dialectTagText, { color: theme.text }]}>
                              {c.region === 'BAC' ? 'Giọng Bắc' : c.region === 'NAM' ? 'Giọng Nam' : 'Giọng Trung'}
                            </Text>
                          </View>
                          <View style={s.typeTag}>
                            <Text style={s.typeTagText}>SPEAKING</Text>
                          </View>
                        </View>
                        <Text style={s.challengeContent} numberOfLines={1}>{`"${c.contentText}"`}</Text>
                        <Text style={s.recordText}>
                          Kỷ lục: <Text style={{ color: isCompleted ? '#10B981' : '#64748B', fontFamily: 'Nunito-Black' }}>
                            {isCompleted ? `${score} Điểm` : 'Chưa thử'}
                          </Text>
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => startPractice(c)}
                        disabled={isCompleted}
                        style={[s.practiceBtn, isCompleted && s.practiceBtnDone]}
                      >
                        <Text style={[s.practiceBtnText, isCompleted && s.practiceBtnTextDone]}>
                          {isCompleted ? 'Đạt' : 'Nói'}
                        </Text>
                        <DoodleIcon
                          name={isCompleted ? "checkmark" : "mic"}
                          size={12}
                          color={isCompleted ? "#94A3B8" : "white"}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* TAB CONTENT: LEADERBOARD */}
          {activeTab === 'LEADERBOARD' && (
            <View style={{ gap: 16 }}>
              {leaderboard.length === 0 ? (
                <View style={s.emptyState}>
                  <Text style={{ fontSize: 50 }}>👻</Text>
                  <Text style={s.emptyTitle}>Bảng vàng trống trơn</Text>
                  <Text style={s.emptyDesc}>Hãy là người đầu tiên luyện nói để lên đỉnh bảng tuần nhé!</Text>
                </View>
              ) : (
                <View style={{ gap: 12 }}>
                  {renderPodium()}

                  <Text style={s.sectionHeaderTitle}>Bảng vàng bảng xếp hạng</Text>
                  {leaderboard.slice(3).map((e) => {
                    const isMe = e.accountId === user?.id;
                    return (
                      <View key={e.accountId} style={[s.rankRow, isMe && s.rankRowMe]}>
                        <View style={[s.rankNumberBadge, isMe && { backgroundColor: COLORS.primary }]}>
                          <Text style={[s.rankNumberText, isMe && { color: 'white' }]}>{e.rankPosition}</Text>
                        </View>
                        <Avatar uri={e.avatarUrl || e.avatar_url} name={e.fullName} size={32} borderRadius={16} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={s.rankRowName} numberOfLines={1}>{e.fullName || 'Học viên'}{isMe ? ' (Bạn)' : ''}</Text>
                          <Text style={s.rankRowSub}>Hoàn thành: {e.challengesCompleted}/10 câu</Text>
                        </View>
                        <View style={s.rankRowScore}>
                          <Text style={s.rankRowScoreVal}>{e.totalXp}</Text>
                          <Text style={s.rankRowScoreLabel}>XP</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* TAB CONTENT: HISTORY */}
          {activeTab === 'HISTORY' && (
            <View style={{ gap: 16 }}>
              {history.length === 0 ? (
                <View style={s.emptyState}>
                  <Text style={{ fontSize: 50 }}>🏝️</Text>
                  <Text style={s.emptyTitle}>Chưa có mùa giải trước</Text>
                  <Text style={s.emptyDesc}>Mùa giải đầu tiên đang mở, hãy tham gia ngay để ghi dấu lịch sử nhé!</Text>
                </View>
              ) : (
                <View style={{ gap: 16 }}>
                  <Text style={s.sectionHeaderTitle}>Lịch sử giải đấu tuần trước</Text>
                  {history.map((season) => {
                    const formattedDate = season.endsAt
                      ? new Date(season.endsAt).toLocaleDateString('vi-VN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })
                      : 'N/A';

                    return (
                      <View key={season.id} style={s.historyCard}>
                        <View style={s.historyHeader}>
                          <Text style={s.historyTitle}>{season.name}</Text>
                          <Text style={s.historyDate}>📅 {formattedDate}</Text>
                        </View>
                        <View style={s.winnersContainer}>
                          {season.winners && season.winners.length > 0 ? (
                            season.winners.map((winner) => {
                              const rankEmoji = winner.rankPosition === 1 ? '🥇' : winner.rankPosition === 2 ? '🥈' : '🥉';
                              return (
                                <View key={winner.email} style={s.winnerRow}>
                                  <Text style={{ fontSize: 16, marginRight: 4 }}>{rankEmoji}</Text>
                                  <Avatar uri={winner.avatarUrl || winner.avatar_url} name={winner.fullName} size={24} borderRadius={12} />
                                  <Text style={s.winnerName} numberOfLines={1}>{winner.fullName || 'Học viên'}</Text>
                                  <View style={{ flex: 1 }} />
                                  <View style={s.winnerBadge}>
                                    <Text style={s.winnerBadgeText}>{winner.totalXp} XP</Text>
                                  </View>
                                </View>
                              );
                            })
                          ) : (
                            <Text style={s.noDataText}>Không có dữ liệu vinh danh</Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* PRACTICE SPEAKING DIALOG MODAL */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          if (!isAnalyzing) setIsModalOpen(false);
        }}
      >
        <View style={s.modalOverlay}>
          {activeChallenge && (
            <View style={s.modalContent}>
              {/* Modal Header */}
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>LUYỆN NÓI THỬ THÁCH</Text>
                <Pressable
                  onPress={() => {
                    if (!isAnalyzing) {
                      setIsModalOpen(false);
                      setAiResult(null);
                      setSubmitStatus(null);
                    }
                  }}
                  style={s.modalCloseBtn}
                >
                  <DoodleIcon name="close" size={22} color="#1f2937" />
                </Pressable>
              </View>

              {/* Modal Scroll Content */}
              <ScrollView contentContainerStyle={s.modalScroll} showsVerticalScrollIndicator={false}>
                {/* Score Target Header */}
                <View style={s.targetPillRow}>
                  <Text style={s.targetPillText}>GIỌNG: {activeChallenge.region === 'BAC' ? 'BẮC' : activeChallenge.region === 'NAM' ? 'NAM' : 'TRUNG'}</Text>
                  <View style={s.highScorePill}>
                    <Text style={s.highScorePillText}>Kỷ lục: {activeChallenge.userHighScore ?? 0}đ</Text>
                  </View>
                </View>

                {/* target Vietnamese phrase */}
                <View style={s.phraseCard}>
                  <Text style={s.phraseLabel}>MẪU CÂU CẦN ĐỌC</Text>
                  <Text style={s.phraseText}>{`"${activeChallenge.contentText}"`}</Text>

                  {/* Play TTS button */}
                  <Pressable
                    onPress={() => playTTS(activeChallenge.contentText, activeChallenge.region)}
                    disabled={playingTTS}
                    style={s.speakerBtn}
                  >
                    {playingTTS ? (
                      <ActivityIndicator size="small" color="#1f2937" />
                    ) : (
                      <>
                        <DoodleIcon name="volume-high" size={20} color="#1f2937" />
                        <Text style={s.speakerBtnText}>Nghe phát âm mẫu</Text>
                      </>
                    )}
                  </Pressable>
                </View>

                {/* Recorder Control */}
                <View style={s.recorderArea}>
                  <Pressable
                    onLongPress={startRecording}
                    onPressOut={stopRecording}
                    style={[
                      s.micCircle,
                      isRecording && { backgroundColor: '#ef4444', transform: [{ scale: 1.1 }] }
                    ]}
                  >
                    <DoodleIcon name={isRecording ? "stop" : "mic"} size={36} color="white" />
                  </Pressable>
                  <Text style={s.recorderHint}>
                    {isRecording ? "Đang thu âm... Thả tay để kết thúc" : "Nhấn giữ Micro để phát âm"}
                  </Text>
                </View>

                {/* AI evaluation loading state */}
                {isAnalyzing && (
                  <View style={s.evaluatingBox}>
                    <ActivityIndicator size="small" color="#49B6E5" style={{ marginBottom: 8 }} />
                    <Text style={s.evaluatingText}>AI đang chấm điểm phát âm của bạn...</Text>
                  </View>
                )}

                {/* Submit status alert */}
                {submitStatus && (
                  <View style={[
                    s.statusAlert,
                    submitStatus.updated ? { backgroundColor: '#fef3c7', borderColor: '#d97706' } : { backgroundColor: '#e0f2fe', borderColor: '#0284c7' }
                  ]}>
                    <DoodleIcon
                      name={submitStatus.updated ? "sparkles" : "trophy-outline"}
                      size={20}
                      color={submitStatus.updated ? "#d97706" : "#0284c7"}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.statusAlertTitle, { color: submitStatus.updated ? '#b45309' : '#0369a1' }]}>
                        {submitStatus.updated ? "KỶ LỤC MỚI! 🎉" : "HOÀN THÀNH!"}
                      </Text>
                      <Text style={s.statusAlertDesc}>
                        {submitStatus.updated
                          ? `Tuyệt vời! Bạn đã phá kỷ lục cá nhân với ${submitStatus.finalScore} điểm!`
                          : `Điểm số đạt được: ${submitStatus.finalScore}đ. Kỷ lục hiện tại: ${submitStatus.previousHighScore || submitStatus.finalScore}đ.`}
                      </Text>
                    </View>
                  </View>
                )}

                {/* AI Result Report */}
                {aiResult && !isAnalyzing && (
                  <View style={s.resultDetailsCard}>
                    <View style={s.resultDetailHeader}>
                      <Text style={s.resultDetailTitle}>KẾT QUẢ PHÂN TÍCH</Text>
                      <View style={[
                        s.accuracyBadge,
                        aiResult.score >= 60 ? { backgroundColor: '#d1fae5', borderColor: '#10b981' } : { backgroundColor: '#fee2e2', borderColor: '#ef4444' }
                      ]}>
                        <Text style={[
                          s.accuracyBadgeText,
                          { color: aiResult.score >= 60 ? '#047857' : '#b91c1c' }
                        ]}>
                          {aiResult.score}% khớp
                        </Text>
                      </View>
                    </View>

                    <Text style={s.metaLabel}>TỪ AI NGHE ĐƯỢC</Text>
                    <Text style={s.transcriptionText}>{`"${aiResult.transcription}"`}</Text>

                    {/* Word Details Highlights */}
                    {aiResult.wordDetails && aiResult.wordDetails.length > 0 && (
                      <View style={s.wordDetailsRow}>
                        {aiResult.wordDetails.map((wordItem, wIdx) => {
                          const isWrong = wordItem.status === 'wrong';
                          const isNear = wordItem.status === 'near';
                          const wordColor = isWrong ? '#EF4444' : isNear ? '#F59E0B' : '#10B981';

                          return (
                            <Text
                              key={wIdx}
                              style={[
                                s.alignedWord,
                                { color: wordColor },
                                isWrong && { textDecorationLine: 'underline', textDecorationColor: '#1f2937' }
                              ]}
                            >
                              {wordItem.word}
                            </Text>
                          );
                        })}
                      </View>
                    )}

                    <Text style={[s.metaLabel, { marginTop: 12 }]}>AI GÓP Ý PHÁT ÂM</Text>
                    <View style={s.feedbackBox}>
                      <Text style={s.feedbackText}>{aiResult.feedback}</Text>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Modal Footer */}
              <View style={s.modalFooter}>
                <Pressable
                  onPress={() => {
                    setIsModalOpen(false);
                    setAiResult(null);
                    setSubmitStatus(null);
                  }}
                  style={s.modalCloseActionButton}
                >
                  <Text style={s.modalCloseActionButtonText}>Đóng</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FDF5E6',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FDF5E6',
    padding: 24,
  },
  errorTitle: {
    fontSize: 22,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginBottom: 8,
  },
  errorDesc: {
    fontSize: 13,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#49B6E5',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  retryBtnText: {
    fontSize: 13,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 2,
    borderBottomColor: '#1f2937',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  headerSub: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 20,
    paddingBottom: 40,
  },
  billboardCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#1f2937',
    padding: 20,
    shadowColor: '#1f2937',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  billboardTop: {
    marginBottom: 16,
  },
  tagContainer: {
    alignSelf: 'flex-start',
    backgroundColor: '#C084FC',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  tagText: {
    fontSize: 9,
    fontFamily: 'Nunito-Black',
    color: 'white',
    letterSpacing: 0.5,
  },
  billboardDesc: {
    fontSize: 13,
    color: '#475569',
    fontFamily: 'Nunito-Bold',
    lineHeight: 18,
  },
  timerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFE4E6',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 20,
    padding: 12,
    gap: 12,
  },
  timerIcon: {
    padding: 4,
  },
  timerLabel: {
    fontSize: 9,
    fontFamily: 'Nunito-Black',
    color: '#E11D48',
    letterSpacing: 0.5,
  },
  timerValue: {
    fontSize: 18,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    padding: 3,
    gap: 3,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    gap: 5,
  },
  tabButtonActive: {
    backgroundColor: '#49B6E5',
  },
  tabButtonText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
  },
  tabButtonTextActive: {
    color: 'white',
  },
  statsCard: {
    backgroundColor: '#6366F1',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#1f2937',
    padding: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  statsCardTitle: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#EEF2FF',
    letterSpacing: 1,
    marginBottom: 12,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 10,
    alignItems: 'center',
  },
  statLabelText: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#E0E7FF',
    marginBottom: 4,
  },
  statValText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginBottom: 4,
  },
  challengeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 20,
    padding: 12,
    gap: 12,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  challengeRowDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#10B981',
    shadowColor: '#10B981',
  },
  challengeIndexBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeIndexText: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  dialectTag: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  dialectTagText: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
  },
  typeTag: {
    backgroundColor: '#EEF2FF',
    borderColor: '#1f2937',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  typeTagText: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#4F46E5',
  },
  challengeContent: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginVertical: 2,
  },
  recordText: {
    fontSize: 9,
    fontFamily: 'Nunito-Bold',
    color: '#94A3B8',
  },
  practiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#49B6E5',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  practiceBtnDone: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    shadowOpacity: 0,
    elevation: 0,
  },
  practiceBtnText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
  practiceBtnTextDone: {
    color: '#94A3B8',
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  emptyDesc: {
    fontSize: 12,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 240,
  },
  podiumSection: {
    backgroundColor: '#BAE6FD',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginBottom: 8,
    overflow: 'hidden',
  },
  podiumHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 6,
    alignItems: 'center',
  },
  podiumTitle: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#0369A1',
    letterSpacing: 1,
  },
  podiumContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    padding: 16,
    gap: 6,
    paddingTop: 24,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
    maxWidth: 100,
  },
  podiumCrown: {
    fontSize: 20,
    marginBottom: 2,
  },
  podiumAvatar: {
    borderWidth: 2.5,
    backgroundColor: 'white',
    marginBottom: 4,
  },
  podiumName: {
    fontSize: 9,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    marginBottom: 4,
    textAlign: 'center',
  },
  podiumPedestal: {
    width: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderRightWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  podiumRank: {
    fontSize: 16,
    fontFamily: 'Nunito-Black',
    lineHeight: 18,
  },
  podiumScoreText: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
    marginTop: 2,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1f2937',
    padding: 8,
    gap: 10,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  rankRowMe: {
    borderColor: '#9333EA',
    shadowColor: '#9333EA',
    backgroundColor: '#FAF5FF',
  },
  rankNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumberText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  rankRowName: {
    fontSize: 12,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  rankRowSub: {
    fontSize: 8,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    marginTop: 1,
  },
  rankRowScore: {
    backgroundColor: '#FEFCE8',
    borderColor: '#1f2937',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  rankRowScoreVal: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    lineHeight: 12,
  },
  rankRowScoreLabel: {
    fontSize: 7,
    fontFamily: 'Nunito-Black',
    color: '#64748B',
  },
  historyCard: {
    backgroundColor: '#FFFDF9',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    padding: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  historyHeader: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
    marginBottom: 10,
  },
  historyTitle: {
    fontSize: 13,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  historyDate: {
    fontSize: 9,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    marginTop: 2,
  },
  winnersContainer: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#1f2937',
    borderRadius: 16,
    padding: 10,
    gap: 8,
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  winnerName: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#334155',
    flex: 1,
  },
  winnerBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  winnerBadgeText: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#B45309',
  },
  noDataText: {
    fontSize: 10,
    fontStyle: 'italic',
    color: '#94A3B8',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderColor: '#1f2937',
    height: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 3,
    borderBottomColor: '#1f2937',
    backgroundColor: '#BAE6FD',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  modalTitle: {
    fontSize: 14,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    padding: 20,
    gap: 16,
  },
  targetPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  targetPillText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#0284c7',
    backgroundColor: '#E0F2FE',
    borderWidth: 1.5,
    borderColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  highScorePill: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  highScorePillText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#047857',
  },
  phraseCard: {
    backgroundColor: '#FFFDF9',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  phraseLabel: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#94A3B8',
    letterSpacing: 1,
    marginBottom: 6,
  },
  phraseText: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    textAlign: 'center',
    lineHeight: 26,
    fontStyle: 'italic',
    marginBottom: 16,
  },
  speakerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: '#1f2937',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  speakerBtnText: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  recorderArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  micCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#49B6E5',
    borderWidth: 3,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1f2937',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  recorderHint: {
    fontSize: 11,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
    marginTop: 4,
  },
  evaluatingBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evaluatingText: {
    fontSize: 11,
    fontFamily: 'Nunito-Bold',
    color: '#64748B',
  },
  statusAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 18,
    padding: 12,
    gap: 10,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  statusAlertTitle: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
  },
  statusAlertDesc: {
    fontSize: 10,
    fontFamily: 'Nunito-Bold',
    color: '#334155',
    marginTop: 2,
  },
  resultDetailsCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2.5,
    borderColor: '#1f2937',
    borderRadius: 24,
    padding: 16,
    shadowColor: '#1f2937',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  resultDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 8,
    marginBottom: 10,
  },
  resultDetailTitle: {
    fontSize: 10,
    fontFamily: 'Nunito-Black',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  accuracyBadge: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1.5,
  },
  accuracyBadgeText: {
    fontSize: 9,
    fontFamily: 'Nunito-Black',
  },
  metaLabel: {
    fontSize: 8,
    fontFamily: 'Nunito-Black',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  transcriptionText: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  wordDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 8,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  alignedWord: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    fontStyle: 'italic',
  },
  feedbackBox: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
  },
  feedbackText: {
    fontSize: 11,
    fontFamily: 'Nunito-Bold',
    color: '#475569',
    lineHeight: 16,
    fontStyle: 'italic',
  },
  modalFooter: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 2,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCloseActionButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: '#1f2937',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  modalCloseActionButtonText: {
    fontSize: 11,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
});
