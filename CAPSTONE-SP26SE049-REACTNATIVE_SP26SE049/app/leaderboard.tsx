import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { useGameStore } from '@/store/useGameStore';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { Avatar } from '@/components/ui/Avatar';

interface LeaderboardEntry {
  rankPosition: number;
  accountId: string;
  fullName: string;
  avatarUrl?: string;
  avatar_url?: string;
  totalStars: number;
  challengesCompleted?: number;
  currentStreakDays?: number;
  badgeCount?: number;
}

const REGIONS = [
  { label: 'Miền Bắc', value: 'NORTH', icon: 'temple-north' as const },
  { label: 'Miền Trung', value: 'CENTRAL', icon: 'temple-central' as const },
  { label: 'Miền Nam', value: 'SOUTH', icon: 'temple-south' as const },
];

const PodiumItem = ({ entry, userId }: { entry: LeaderboardEntry; userId?: string }) => {
  const rank = entry.rankPosition;
  const isMe = entry.accountId === userId;

  const podConfig = rank === 1
    ? { bg: '#FEFCE8', borderColor: '#F59E0B', height: 80, size: 56, icon: 'crown', shadow: '#F59E0B' }
    : rank === 2
    ? { bg: '#F8FAFC', borderColor: '#94A3B8', height: 60, size: 48, icon: 'medal-silver', shadow: '#94A3B8' }
    : { bg: '#FFF7ED', borderColor: '#FB923C', height: 44, size: 44, icon: 'medal-bronze', shadow: '#FB923C' };

  const avatarUrl = entry.avatar_url || entry.avatarUrl;

  return (
    <View style={styles.podiumItem}>
      <DoodleIcon name={podConfig.icon} size={24} color={podConfig.borderColor} style={styles.podiumCrown as any} />
      <Avatar
        uri={avatarUrl}
        name={entry.fullName}
        size={podConfig.size}
        borderRadius={podConfig.size / 2}
        style={[
          styles.podiumAvatar,
          { width: podConfig.size, height: podConfig.size, borderColor: podConfig.borderColor },
          isMe && { borderColor: COLORS.primary, borderWidth: 3 }
        ]}
      />
      {isMe && (
        <View style={styles.meIndicator}>
          <Text style={{ fontSize: 7, fontWeight: '900', color: 'white' }}>BẠN</Text>
        </View>
      )}
      <Text style={styles.podiumName} numberOfLines={1}>{entry.fullName || 'Người học'}</Text>
      <View style={[styles.podiumPedestal, {
        height: podConfig.height,
        backgroundColor: podConfig.bg,
        borderColor: podConfig.borderColor,
        shadowColor: podConfig.shadow,
      }]}>
        <Text style={[styles.podiumRank, { color: podConfig.borderColor }]}>#{rank}</Text>
        <View style={styles.podiumStars}>
          <DoodleIcon name="star" size={11} color="#F59E0B" />
          <Text style={styles.podiumStarText}>{entry.totalStars || 0}</Text>
        </View>
      </View>
    </View>
  );
};

const RankRow = ({ entry, index, userId }: { entry: LeaderboardEntry; index: number; userId?: string }) => {
  const isMe = entry.accountId === userId;
  const avatarUrl = entry.avatar_url || entry.avatarUrl;

  return (
    <View style={[styles.rankRow, isMe && styles.rankRowMe]}>
      <View style={[styles.rankNumber, isMe && styles.rankNumberMe]}>
        <Text style={[styles.rankNumberText, isMe && { color: 'white' }]}>{entry.rankPosition}</Text>
      </View>
      <Avatar
        uri={avatarUrl}
        name={entry.fullName}
        size={38}
        borderRadius={12}
        style={[styles.rankAvatar, isMe && { borderColor: COLORS.primary }]}
      />
      <View style={styles.rankInfo}>
        <Text style={styles.rankName} numberOfLines={1}>
          {entry.fullName || 'Người học'}{isMe ? ' (Bạn)' : ''}
        </Text>
        <View style={styles.rankMeta}>
          <DoodleIcon name="flame" size={10} color="#F97316" />
          <Text style={styles.rankMetaText}>{entry.currentStreakDays || 0}d</Text>
          <DoodleIcon name="trophy" size={10} color="#9333EA" style={{ marginLeft: 6 }} />
          <Text style={styles.rankMetaText}>{entry.badgeCount || 0}</Text>
        </View>
      </View>
      <View style={styles.rankStarBadge}>
        <DoodleIcon name="star" size={13} color="#F59E0B" />
        <Text style={styles.rankStarText}>{entry.totalStars || 0}</Text>
      </View>
    </View>
  );
};

export default function LeaderboardScreen() {
  const router = useRouter();
  const { user } = useGameStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scope, setScope] = useState<'GLOBAL' | 'REGIONAL'>('REGIONAL');
  const [region, setRegion] = useState(() => {
    const r = (user?.region || 'SOUTH').toUpperCase();
    if (r.includes('BAC') || r === 'NORTH') return 'NORTH';
    if (r.includes('TRUNG') || r === 'CENTRAL') return 'CENTRAL';
    return 'SOUTH';
  });
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<LeaderboardEntry | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = scope === 'GLOBAL'
        ? await apiService.getGlobalLeaderboard()
        : await apiService.getRegionalLeaderboard(region);

      if (res.success && res.data) {
        const data = res.data;
        setEntries(data.entries ?? []);
        setMyRank(data.myRank ?? null);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scope, region]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [scope, region]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const ordered3 = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Background grid */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#grid)" />
          </Svg>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            <View style={styles.headerIcon}>
              <DoodleIcon name="trophy" size={22} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Bảng Xếp Hạng</Text>
              <Text style={styles.headerSub}>
                {scope === 'GLOBAL' ? 'Toàn quốc' : REGIONS.find(r => r.value === region)?.label}
              </Text>
            </View>
          </View>
          <Pressable onPress={load} disabled={loading} style={styles.refreshBtn}>
            <DoodleIcon name="refresh" size={18} color={loading ? COLORS.textSecondary : COLORS.text} />
          </Pressable>
        </View>

        {/* Scope Toggle */}
        <View style={styles.controls}>
          <View style={styles.scopeToggle}>
            {(['REGIONAL', 'GLOBAL'] as const).map(s => (
              <Pressable
                key={s}
                onPress={() => setScope(s)}
                style={[styles.scopeBtn, scope === s && styles.scopeBtnActive]}
              >
                <DoodleIcon
                  name={s === 'GLOBAL' ? 'globe-outline' : 'location-outline'}
                  size={13}
                  color={scope === s ? 'white' : COLORS.textSecondary}
                />
                <Text style={[styles.scopeBtnText, scope === s && styles.scopeBtnTextActive]}>
                  {s === 'GLOBAL' ? 'Toàn quốc' : 'Khu vực'}
                </Text>
              </Pressable>
            ))}
          </View>

          {scope === 'REGIONAL' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}
              contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }}>
              {REGIONS.map(r => (
                <Pressable
                  key={r.value}
                  onPress={() => setRegion(r.value)}
                  style={[styles.regionChip, region === r.value && styles.regionChipActive]}
                >
                  <Text style={[styles.regionChipText, region === r.value && styles.regionChipTextActive]}>
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <DoodleLoading message="Đang tải bảng vàng..." />
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>🏜️</Text>
            <Text style={styles.errorTitle}>Ôi! Có lỗi rồi</Text>
            <Text style={styles.errorDesc}>Không thể kết nối bảng xếp hạng lúc này.</Text>
            <Pressable onPress={load} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Thử lại</Text>
            </Pressable>
          </View>
        ) : entries.length === 0 ? (
          <View style={styles.errorContainer}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>👻</Text>
            <Text style={styles.errorTitle}>Bảng vàng trống trơn</Text>
            <Text style={styles.errorDesc}>Hãy là người đầu tiên ghi tên lên đây nhé!</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          >
            {/* Podium */}
            {top3.length > 0 && (
              <View style={styles.podiumSection}>
                <View style={styles.podiumContainer}>
                  {ordered3.map((e) => (
                    <PodiumItem key={e.accountId} entry={e} userId={user?.id} />
                  ))}
                </View>
              </View>
            )}

            {/* My rank (if not in top 3) */}
            {myRank && myRank.rankPosition > 3 && (
              <View style={styles.myRankSection}>
                <Text style={styles.myRankLabel}>VỊ TRÍ CỦA BẠN</Text>
                <RankRow entry={myRank} index={0} userId={user?.id} />
              </View>
            )}

            {/* Rest of ranking */}
            {rest.length > 0 && (
              <View style={styles.rankSection}>
                <View style={styles.rankSectionHeader}>
                  <DoodleIcon name="medal" size={18} color={COLORS.primary} />
                  <Text style={styles.rankSectionTitle}>Thứ Hạng Khác</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{entries.length} người</Text>
                  </View>
                </View>
                <View style={styles.rankList}>
                  {rest.map((e, i) => (
                    <RankRow key={e.accountId} entry={e} index={i} userId={user?.id} />
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border,
    gap: 10,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2,
  },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#FEFCE8', borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0,
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  refreshBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  controls: { padding: 16, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  scopeToggle: {
    flexDirection: 'row', backgroundColor: '#F8FAFC',
    borderRadius: 14, borderWidth: 2, borderColor: COLORS.border,
    padding: 3, gap: 3,
    shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0,
  },
  scopeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 8, borderRadius: 11, gap: 5,
  },
  scopeBtnActive: { backgroundColor: COLORS.primary },
  scopeBtnText: { fontSize: 11, fontWeight: '900', color: COLORS.textSecondary },
  scopeBtnTextActive: { color: 'white' },
  regionChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12,
    borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: 'white',
  },
  regionChipActive: { backgroundColor: '#BAE6FD', borderColor: COLORS.primary },
  regionChipText: { fontSize: 11, fontWeight: '900', color: COLORS.textSecondary },
  regionChipTextActive: { color: '#0369A1' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  errorTitle: { fontSize: 22, fontWeight: '900', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  errorDesc: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center', marginBottom: 20 },
  retryBtn: {
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14,
    backgroundColor: COLORS.primary, borderWidth: 2, borderColor: COLORS.border,
    shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0,
  },
  retryBtnText: { fontSize: 13, fontWeight: '900', color: 'white' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  podiumSection: {
    backgroundColor: '#BAE6FD', borderRadius: 24,
    borderWidth: 2.5, borderColor: COLORS.border,
    shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0,
    marginBottom: 20, overflow: 'hidden',
  },
  podiumContainer: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center',
    padding: 20, gap: 8, paddingTop: 32,
  },
  podiumItem: { alignItems: 'center', flex: 1, maxWidth: 110 },
  podiumCrown: { fontSize: 24, marginBottom: 4 },
  podiumAvatar: {
    borderRadius: 100, borderWidth: 2.5,
    backgroundColor: 'white', alignItems: 'center', justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
  meIndicator: {
    backgroundColor: COLORS.primary, borderRadius: 6,
    paddingHorizontal: 4, paddingVertical: 1, marginBottom: 4,
  },
  podiumName: { fontSize: 11, fontWeight: '900', color: COLORS.text, marginBottom: 4, textAlign: 'center' },
  podiumPedestal: {
    width: '100%', borderTopLeftRadius: 16, borderTopRightRadius: 16,
    borderTopWidth: 2.5, borderLeftWidth: 2.5, borderRightWidth: 2.5,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 3, height: 0 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2,
  },
  podiumRank: { fontSize: 20, fontWeight: '900', lineHeight: 24 },
  podiumStars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  podiumStarText: { fontSize: 10, fontWeight: '900', color: COLORS.text },
  myRankSection: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 16, borderWidth: 2, borderColor: COLORS.border,
    shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0,
  },
  myRankLabel: {
    fontSize: 9, fontWeight: '900', color: COLORS.textSecondary,
    letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase',
  },
  rankSection: {
    backgroundColor: 'white', borderRadius: 20,
    borderWidth: 2.5, borderColor: COLORS.border,
    shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0,
    padding: 16,
  },
  rankSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  rankSectionTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: COLORS.text },
  countBadge: {
    backgroundColor: '#F1F5F9', borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 8, paddingVertical: 3,
    shadowColor: COLORS.border, shadowOffset: { width: 1, height: 1 }, shadowOpacity: 1, shadowRadius: 0,
  },
  countBadgeText: { fontSize: 10, fontWeight: '900', color: COLORS.text },
  rankList: { gap: 8 },
  rankRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'white', borderRadius: 14,
    borderWidth: 2, borderColor: COLORS.border,
    padding: 10,
    shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0,
  },
  rankRowMe: { shadowColor: '#9333EA', borderColor: '#9333EA' },
  rankNumber: {
    width: 30, height: 30, borderRadius: 10,
    backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.border, shadowOffset: { width: 1, height: 1 }, shadowOpacity: 1, shadowRadius: 0,
  },
  rankNumberMe: { backgroundColor: '#9333EA' },
  rankNumberText: { fontSize: 12, fontWeight: '900', color: COLORS.text },
  rankAvatar: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  rankAvatarImg: { width: '100%', height: '100%' },
  rankInfo: { flex: 1, minWidth: 0 },
  rankName: { fontSize: 13, fontWeight: '900', color: COLORS.text },
  rankMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 3 },
  rankMetaText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  rankStarBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#FEFCE8', borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.border,
    paddingHorizontal: 8, paddingVertical: 4,
    shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0,
  },
  rankStarText: { fontSize: 12, fontWeight: '900', color: COLORS.text },
});
