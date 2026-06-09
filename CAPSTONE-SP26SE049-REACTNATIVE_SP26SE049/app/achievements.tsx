import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  Image, Modal, RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';

type Tab = 'ALL' | 'EARNED' | 'LOCKED';

interface MergedBadge {
  id: string;
  name: string;
  iconUrl?: string;
  code: string;
  earned: boolean;
  earnedAt?: string;
}

const BadgeDetailModal = ({ badge, onClose }: { badge: MergedBadge | null; onClose: () => void }) => {
  if (!badge) return null;
  return (
    <Modal visible={!!badge} transparent animationType="fade" onRequestClose={onClose}>
      <View style={ms.overlay}>
        <View style={ms.modal}>
          <View style={[ms.iconContainer, badge.earned ? ms.iconEarned : ms.iconLocked]}>
            {badge.iconUrl
              ? <Image source={{ uri: badge.iconUrl }} style={{ width: 80, height: 80 }} resizeMode="contain"
                  onError={() => {}} />
              : <DoodleIcon name="trophy" size={60} color={badge.earned ? '#F59E0B' : '#CBD5E1'} />
            }
            {!badge.earned && (
              <View style={ms.lockOverlay}><DoodleIcon name="lock-closed" size={32} color="#94A3B8" /></View>
            )}
          </View>
          <Text style={ms.badgeName}>{badge.name}</Text>
          <Text style={ms.badgeDesc}>
            {badge.earned ? 'Bạn đã xuất sắc chinh phục được danh hiệu này!' : 'Danh hiệu này vẫn đang chờ bạn khám phá đó!'}
          </Text>
          <View style={[ms.statusChip, badge.earned ? ms.statusEarned : ms.statusLocked]}>
            <DoodleIcon name={badge.earned ? 'star' : 'lock-closed'} size={13} color={badge.earned ? COLORS.text : '#94A3B8'} />
            <Text style={[ms.statusText, badge.earned ? { color: COLORS.text } : { color: '#94A3B8' }]}>
              {badge.earned ? 'Đã đạt được' : 'Chưa mở khóa'}
            </Text>
          </View>
          {badge.earned && badge.earnedAt && (
            <View style={ms.dateChip}>
              <DoodleIcon name="checkmark-circle" size={12} color="#10B981" />
              <Text style={ms.dateText}>Ngày đạt: {new Date(badge.earnedAt).toLocaleDateString('vi-VN')}</Text>
            </View>
          )}
          <Pressable onPress={onClose} style={ms.closeBtn}>
            <Text style={ms.closeBtnText}>Đóng</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const ms = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modal: { width: '100%', maxWidth: 340, backgroundColor: 'white', borderRadius: 28, borderWidth: 3, borderColor: COLORS.border, shadowColor: COLORS.border, shadowOffset: { width: 8, height: 8 }, shadowOpacity: 1, shadowRadius: 0, padding: 28, alignItems: 'center', gap: 14 },
  iconContainer: { width: 128, height: 128, borderRadius: 28, borderWidth: 2.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  iconEarned: { backgroundColor: '#FEFCE8' },
  iconLocked: { backgroundColor: '#F1F5F9' },
  lockOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  badgeName: { fontSize: 22, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  badgeDesc: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 2, borderColor: COLORS.border, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  statusEarned: { backgroundColor: '#FCD34D' },
  statusLocked: { backgroundColor: '#F1F5F9' },
  statusText: { fontSize: 12, fontWeight: '900' },
  dateChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0FDF4', borderRadius: 12, borderWidth: 1.5, borderColor: '#D1FAE5', paddingHorizontal: 12, paddingVertical: 6 },
  dateText: { fontSize: 11, fontWeight: '900', color: '#15803D' },
  closeBtn: { width: '100%', height: 50, backgroundColor: 'white', borderRadius: 16, borderWidth: 2.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, marginTop: 4 },
  closeBtnText: { fontSize: 14, fontWeight: '900', color: COLORS.text },
});

export default function AchievementsScreen() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<any[]>([]);
  const [myBadges, setMyBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>('ALL');
  const [selected, setSelected] = useState<MergedBadge | null>(null);

  const load = async () => {
    try {
      const [catRes, myRes] = await Promise.all([
        apiService.getBadgeCatalog(),
        apiService.getMyBadges(),
      ]);
      if (catRes.success && catRes.data) setCatalog(Array.isArray(catRes.data) ? catRes.data : []);
      if (myRes.success && myRes.data) setMyBadges(Array.isArray(myRes.data) ? myRes.data : []);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  const merged: MergedBadge[] = useMemo(() => {
    const earnedMap = new Map(myBadges.map(b => [b.badge?.code ?? b.code, b]));
    return catalog.map(item => {
      const earned = earnedMap.get(item.code);
      return { ...item, earned: !!earned, earnedAt: earned?.earnedAt };
    });
  }, [catalog, myBadges]);

  const filtered = useMemo(() => {
    if (tab === 'EARNED') return merged.filter(b => b.earned);
    if (tab === 'LOCKED') return merged.filter(b => !b.earned);
    return merged;
  }, [merged, tab]);

  const earnedCount = merged.filter(b => b.earned).length;
  const totalCount = merged.length;
  const pct = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  const TABS: { key: Tab; label: string }[] = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'EARNED', label: 'Đã đạt' },
    { key: 'LOCKED', label: 'Chưa đạt' },
  ];

  return (
    <View style={s.container}>
      <SafeAreaView style={s.safeArea} edges={['top', 'left', 'right']}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#grid)" /></Svg>
        </View>

        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={s.headerIcon}>
            <DoodleIcon name="trophy" size={22} color="#0369A1" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Thành Tựu</Text>
            <Text style={s.headerSub}>Hành trình chinh phục huy hiệu</Text>
          </View>
        </View>

        {/* Progress Card */}
        <View style={s.progressCard}>
          <View style={s.progressHeader}>
            <Text style={s.progressLabel}>
              Đã đạt <Text style={{ color: COLORS.primary }}>{earnedCount}</Text>/{totalCount} huy hiệu
            </Text>
            <View style={s.pctBadge}><Text style={s.pctText}>{pct}%</Text></View>
          </View>
          <View style={s.progressBarBg}>
            <View style={[s.progressBarFill, { width: `${pct}%` as any }]} />
          </View>

          <View style={s.statsRow}>
            <View style={s.statCard}>
              <Text style={[s.statVal, { color: COLORS.primary }]}>{earnedCount}</Text>
              <Text style={s.statLabel}>ĐÃ QUY ĐỔI</Text>
            </View>
            <View style={s.statCard}>
              <Text style={[s.statVal, { color: '#CBD5E1' }]}>{totalCount - earnedCount}</Text>
              <Text style={s.statLabel}>CẦN ĐẠT</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={s.tabBar}>
          {TABS.map(t => (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={[s.tab, tab === t.key && s.tabActive]}>
              <Text style={[s.tabText, tab === t.key && s.tabTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Badge Grid */}
        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <DoodleLoading message="Đang tìm kho báu..." />
          </View>
        ) : filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 48 }}>🏜️</Text>
            <Text style={s.emptyTitle}>{tab === 'EARNED' ? 'Trống trải quá...' : 'Bạn đỉnh quá!'}</Text>
            <Text style={s.emptyDesc}>
              {tab === 'EARNED' ? 'Tiếp tục học tập để lấp đầy kho báu nhé!' : 'Tất cả huy hiệu đã được mở khóa!'}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={s.grid}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
          >
            <View style={s.badgeGrid}>
              {filtered.map((badge, i) => (
                <Pressable key={badge.id || i} onPress={() => setSelected(badge)} style={[s.badgeCard, badge.earned && s.badgeCardEarned]}>
                  <View style={[s.badgeIconWrap, badge.earned ? s.badgeIconEarned : s.badgeIconLocked]}>
                    {badge.iconUrl
                      ? <Image source={{ uri: badge.iconUrl }} style={{ width: 44, height: 44, opacity: badge.earned ? 1 : 0.25 }} resizeMode="contain" />
                      : <DoodleIcon name="trophy" size={32} color={badge.earned ? '#F59E0B' : '#CBD5E1'} />
                    }
                    {badge.earned && (
                      <View style={s.earnedBadge}>
                        <DoodleIcon name="checkmark-circle" size={16} color="#F59E0B" />
                      </View>
                    )}
                    {!badge.earned && (
                      <View style={s.lockedOverlay}>
                        <DoodleIcon name="lock-closed" size={16} color="#94A3B8" />
                      </View>
                    )}
                  </View>
                  <Text style={[s.badgeName, !badge.earned && { color: '#94A3B8' }]} numberOfLines={2}>
                    {badge.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}

        <BadgeDetailModal badge={selected} onClose={() => setSelected(null)} />
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#BAE6FD', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  progressCard: { backgroundColor: 'white', margin: 12, borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 16, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  progressLabel: { fontSize: 12, fontWeight: '900', color: COLORS.text },
  pctBadge: { backgroundColor: COLORS.text, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  pctText: { fontSize: 11, fontWeight: '900', color: 'white' },
  progressBarBg: { height: 16, backgroundColor: '#F1F5F9', borderRadius: 8, borderWidth: 2, borderColor: COLORS.border, overflow: 'hidden', marginBottom: 12 },
  progressBarFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 8 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, padding: 10, alignItems: 'center' },
  statVal: { fontSize: 24, fontWeight: '900' },
  statLabel: { fontSize: 8, fontWeight: '900', color: COLORS.textSecondary, marginTop: 2 },
  tabBar: { flexDirection: 'row', backgroundColor: 'white', margin: 12, marginTop: 0, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, padding: 4, gap: 4, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '900', color: COLORS.textSecondary },
  tabTextActive: { color: 'white' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 22, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  emptyDesc: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  grid: { padding: 12, paddingBottom: 32 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeCard: { width: '31%', backgroundColor: 'white', borderRadius: 18, borderWidth: 2, borderColor: COLORS.border, padding: 12, alignItems: 'center', gap: 8, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  badgeCardEarned: { shadowColor: COLORS.primary },
  badgeIconWrap: { width: 64, height: 64, borderRadius: 18, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  badgeIconEarned: { backgroundColor: '#FEFCE8' },
  badgeIconLocked: { backgroundColor: '#F8FAFC' },
  earnedBadge: { position: 'absolute', top: -6, right: -6, backgroundColor: 'white', borderRadius: 10 },
  lockedOverlay: { position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, backgroundColor: '#F1F5F9', borderRadius: 8, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  badgeName: { fontSize: 10, fontWeight: '900', color: COLORS.text, textAlign: 'center', textTransform: 'uppercase' },
});
