import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  RefreshControl, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { useGameStore } from '@/store/useGameStore';

const DIALECT_META: Record<string, { name: string; icon: string; color: string; bg: string }> = {
  NORTH: { name: 'Miền Bắc', icon: 'temple-north', color: COLORS.primary, bg: '#EFF6FF' },
  CENTRAL: { name: 'Miền Trung', icon: 'temple-central', color: '#f97316', bg: '#FFF7ED' },
  SOUTH: { name: 'Miền Nam', icon: 'temple-south', color: '#10b981', bg: '#F0FDF4' },
  BAC: { name: 'Miền Bắc', icon: 'temple-north', color: COLORS.primary, bg: '#EFF6FF' },
  TRUNG: { name: 'Miền Trung', icon: 'temple-central', color: '#f97316', bg: '#FFF7ED' },
  NAM: { name: 'Miền Nam', icon: 'temple-south', color: '#10b981', bg: '#F0FDF4' },
};

export default function RoadmapScreen() {
  const router = useRouter();
  const { user } = useGameStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dialects, setDialects] = useState<any[]>([]);
  const [selectedDialect, setSelectedDialect] = useState<string>('');
  const [levels, setLevels] = useState<any[]>([]);
  const [levelProgress, setLevelProgress] = useState<Record<string, any>>({});
  const [customPath, setCustomPath] = useState<any>(null);

  const load = async () => {
    try {
      const [dRes, customRes] = await Promise.all([
        apiService.getDialects(),
        apiService.getMyCustomPath().catch(() => ({ success: false })),
      ]);

      if (dRes.success && dRes.data) {
        const dList = Array.isArray(dRes.data) ? dRes.data : [];
        setDialects(dList);
        if (!selectedDialect && dList.length > 0) {
          const userRegion = (user?.region || 'SOUTH').toUpperCase();
          const match = dList.find((d: any) =>
            d.name?.toUpperCase().includes(userRegion) ||
            d.dialectCode?.toUpperCase().includes(userRegion.slice(0, 3))
          );
          const first = match || dList[0];
          setSelectedDialect(first?.id || '');
          loadLevels(first?.id || '');
        }
      }

      if ((customRes as any).success && (customRes as any).data) {
        setCustomPath((customRes as any).data);
      }
    } catch { } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadLevels = async (dialectId: string) => {
    if (!dialectId) return;
    try {
      const res = await apiService.getLevels(dialectId);
      if (res.success && res.data) {
        const lvls = Array.isArray(res.data) ? res.data : [];
        const sorted = [...lvls].sort((a, b) => {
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
        setLevels(sorted);
        // Load progress for each level
        lvls.forEach(async (lvl: any) => {
          try {
            const pRes = await apiService.getLevelProgress(lvl.id);
            if (pRes.success) {
              setLevelProgress(prev => ({ ...prev, [lvl.id]: pRes.data }));
            }
          } catch { }
        });
      }
    } catch { }
  };

  useEffect(() => { load(); }, []);

  const handleSelectDialect = (id: string) => {
    setSelectedDialect(id);
    setLevels([]);
    loadLevels(id);
  };

  const handleStartLevel = (level: any) => {
    router.push(`/level-detail?levelId=${level.id}&levelName=${encodeURIComponent(level.name || 'Cấp độ')}` as any);
  };

  const getDialectMeta = (d: any) => {
    const code = (d.dialectCode || d.name || '').toUpperCase();
    if (code.includes('BAC') || code.includes('NORTH') || code.includes('BẮC')) return DIALECT_META.NORTH;
    if (code.includes('TRUNG') || code.includes('CENTRAL')) return DIALECT_META.CENTRAL;
    return DIALECT_META.SOUTH;
  };

  const selectedD = dialects.find(d => d.id === selectedDialect);
  const dMeta = selectedD ? getDialectMeta(selectedD) : DIALECT_META.SOUTH;

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
      <DoodleLoading message="Đang tải lộ trình..." />
    </View>
  );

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
          <View style={[s.headerIcon, { backgroundColor: dMeta.bg }]}>
            <DoodleIcon name={dMeta.icon} size={22} color={dMeta.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Lộ Trình Học Tập</Text>
            <Text style={s.headerSub}>{dMeta.name} — Chinh phục từng cấp độ</Text>
          </View>
        </View>

        {/* Dialect Tabs */}
        {dialects.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabsScroll} contentContainerStyle={{ padding: 12, gap: 8, flexDirection: 'row' }}>
            {dialects.map(d => {
              const m = getDialectMeta(d);
              const isActive = d.id === selectedDialect;
              return (
                <Pressable key={d.id} onPress={() => handleSelectDialect(d.id)}
                  style={[s.dialectTab, isActive && { backgroundColor: m.color, borderColor: m.color }]}>
                  <Text style={[s.dialectTabText, isActive && { color: 'white' }]}>{m.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Custom Path Banner */}
        {customPath && (
          <Pressable style={s.customPathBanner} onPress={() => router.push('/custom-journey' as any)}>
            <View style={s.customPathIcon}><DoodleIcon name="git-branch-outline" size={18} color="#8B5CF6" /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.customPathTitle}>Lộ Trình Cá Nhân Hóa</Text>
              <Text style={s.customPathSub}>Được thiết kế riêng bởi giáo viên của bạn</Text>
            </View>
            <DoodleIcon name="chevron-forward" size={16} color="#8B5CF6" />
          </Pressable>
        )}

        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}>

          {levels.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>Đang tải lộ trình...</Text>
              <Text style={s.emptyDesc}>Vui lòng đợi trong giây lát.</Text>
            </View>
          ) : levels.map((lvl, i) => {
            const prog = levelProgress[lvl.id];
            const completed = prog?.completedQuizzes || 0;
            const total = prog?.totalQuizzes || lvl.quizCount || 1;
            const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
            const stars = prog?.totalStars || 0;
            const isLocked = lvl.isLocked === true || lvl.locked === true;
            const isUnlocked = !isLocked;

            return (
              <View key={lvl.id} style={[s.levelCard, !isUnlocked && s.levelLocked]}>
                <View style={s.levelLeft}>
                  <View style={[s.levelNumCircle, { backgroundColor: isUnlocked ? dMeta.color : '#CBD5E1' }]}>
                    {!isUnlocked
                      ? <DoodleIcon name="lock-closed" size={16} color="white" />
                      : <Text style={s.levelNum}>{i + 1}</Text>
                    }
                  </View>
                  {i < levels.length - 1 && (
                    <View style={[s.connector, { backgroundColor: pct === 100 ? dMeta.color : '#E5E7EB' }]} />
                  )}
                </View>

                <View style={{ flex: 1, paddingBottom: 16 }}>
                  <View style={s.levelTitleRow}>
                    <Text style={[s.levelName, !isUnlocked && { color: '#94A3B8' }]} numberOfLines={2}>{lvl.name || `Cấp độ ${i + 1}`}</Text>
                    {pct === 100 && <View style={s.doneBadge}><Text style={s.doneBadgeText}>✓ Hoàn thành</Text></View>}
                  </View>

                  {stars > 0 && (
                    <Text style={s.starsText}>{'⭐'.repeat(Math.min(3, stars))} {stars} sao</Text>
                  )}

                  <View style={s.progressBarRow}>
                    <View style={s.progressBarBg}>
                      <View style={[s.progressBarFill, { width: `${pct}%` as any, backgroundColor: dMeta.color }]} />
                    </View>
                    <Text style={s.pctText}>{pct}%</Text>
                  </View>

                  <Text style={s.levelSub}>{completed}/{total} bài học hoàn thành</Text>

                  {isUnlocked && (
                    <Pressable style={[s.startBtn, { backgroundColor: dMeta.color }]}
                      onPress={() => handleStartLevel(lvl)}>
                      <DoodleIcon name={pct === 100 ? 'refresh' : pct > 0 ? 'play' : 'play-circle'} size={14} color="white" />
                      <Text style={s.startBtnText}>{pct === 100 ? 'Ôn lại' : pct > 0 ? 'Tiếp tục' : 'Bắt đầu'}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 10, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerIcon: { width: 40, height: 40, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  tabsScroll: { backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#F1F5F9', maxHeight: 70 },
  dialectTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, backgroundColor: 'white' },
  dialectTabText: { fontSize: 11, fontWeight: '900', color: COLORS.text },
  customPathBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FAF5FF', margin: 12, marginBottom: 0, borderRadius: 16, borderWidth: 2, borderColor: '#DDD6FE', padding: 12 },
  customPathIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F5F3FF', borderWidth: 1.5, borderColor: '#DDD6FE', alignItems: 'center', justifyContent: 'center' },
  customPathTitle: { fontSize: 13, fontWeight: '900', color: '#6D28D9' },
  customPathSub: { fontSize: 10, fontWeight: '700', color: '#8B5CF6' },
  empty: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  emptyDesc: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  levelCard: { flexDirection: 'row', gap: 12 },
  levelLocked: { opacity: 0.6 },
  levelLeft: { alignItems: 'center', width: 44 },
  levelNumCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'white', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  levelNum: { fontSize: 18, fontWeight: '900', color: 'white' },
  connector: { width: 3, flex: 1, minHeight: 20, borderRadius: 2, marginTop: 4 },
  levelTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  levelName: { flex: 1, fontSize: 14, fontWeight: '900', color: COLORS.text, lineHeight: 20 },
  doneBadge: { backgroundColor: '#ECFDF5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1.5, borderColor: '#A7F3D0' },
  doneBadgeText: { fontSize: 9, fontWeight: '900', color: '#059669' },
  starsText: { fontSize: 11, fontWeight: '700', color: '#D97706', marginBottom: 6 },
  progressBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  progressBarBg: { flex: 1, height: 10, backgroundColor: '#F1F5F9', borderRadius: 5, borderWidth: 1.5, borderColor: COLORS.border, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 5 },
  pctText: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary, minWidth: 32 },
  levelSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 10 },
  startBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, alignSelf: 'flex-start', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  startBtnText: { fontSize: 11, fontWeight: '900', color: 'white' },
});
