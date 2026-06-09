import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  TextInput, Alert, ActivityIndicator, RefreshControl, Platform, Modal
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

const REGION_OPTIONS = [
  { value: 'NORTH', label: 'Miền Bắc', icon: 'temple-north' as const, color: '#6366f1' },
  { value: 'CENTRAL', label: 'Miền Trung', icon: 'temple-central' as const, color: '#f59e0b' },
  { value: 'SOUTH', label: 'Miền Nam', icon: 'temple-south' as const, color: '#10b981' },
];

const StatCard = ({ icon, value, label, iconColor, bg }: any) => (
  <View style={[ps.statCard, { backgroundColor: bg }]}>
    <DoodleIcon name={icon} size={20} color={iconColor} />
    <Text style={ps.statVal}>{value}</Text>
    <Text style={ps.statLabel}>{label}</Text>
  </View>
);

export default function ProfileScreen() {
  const router = useRouter();
  const { user, setUser, logout } = useGameStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [progress, setProgress] = useState<any>(null);
  const [badges, setBadges] = useState<any[]>([]);

  const [formData, setFormData] = useState({ fullName: '', phone: '', region: '' });

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);
  const [secureOldPassword, setSecureOldPassword] = useState(true);
  const [secureNewPassword, setSecureNewPassword] = useState(true);
  const [secureConfirmPassword, setSecureConfirmPassword] = useState(true);

  const loadProfile = async () => {
    try {
      const [meRes, progressRes, badgeRes] = await Promise.all([
        apiService.getMe(),
        apiService.getUserProgress().catch(() => ({ success: false })),
        apiService.getMyBadges().catch(() => ({ success: false, data: [] })),
      ]);
      if (meRes.success && meRes.data) {
        const d = meRes.data;
        setProfileData(d);
        setFormData({ fullName: d.fullName || '', phone: d.phone || '', region: d.region || '' });
      }
      if ((progressRes as any).success && (progressRes as any).data) setProgress((progressRes as any).data);
      if ((badgeRes as any).success && (badgeRes as any).data) setBadges(Array.isArray((badgeRes as any).data) ? (badgeRes as any).data : []);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { loadProfile(); }, []);

  const handleSave = async () => {
    if (!formData.fullName.trim()) { Alert.alert('Lỗi', 'Vui lòng nhập họ tên.'); return; }
    setSaving(true);
    try {
      const res = await apiService.updateProfile(formData);
      if (res.success) {
        setProfileData((p: any) => ({ ...p, ...formData }));
        setIsEditing(false);
        Alert.alert('Thành công', 'Cập nhật hồ sơ thành công!');
      } else Alert.alert('Lỗi', 'Không thể cập nhật. Thử lại sau.');
    } catch { Alert.alert('Lỗi', 'Không thể kết nối server.'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    const { oldPassword, newPassword, confirmPassword } = passwordForm;
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Lỗi', 'Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);
    if (!hasUppercase || !hasLowercase || !hasDigit || !hasSpecial) {
      Alert.alert('Lỗi', 'Mật khẩu mới phải chứa ít nhất một chữ hoa, một chữ thường, một số và một ký tự đặc biệt.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await apiService.changePassword({ oldPassword, newPassword });
      if (res.success) {
        Alert.alert('Thành công', 'Đổi mật khẩu thành công!');
        closeChangePasswordModal();
      } else {
        Alert.alert('Lỗi', res.error || 'Đổi mật khẩu thất bại. Thử lại sau.');
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể kết nối server.');
    } finally {
      setChangingPassword(false);
    }
  };

  const closeChangePasswordModal = () => {
    setShowChangePassword(false);
    setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    setSecureOldPassword(true);
    setSecureNewPassword(true);
    setSecureConfirmPassword(true);
  };

  const handleLogout = () => {
    const performLogout = async () => {
      try {
        const { storageService } = await import('@/services/storage');
        const rt = await storageService.getRefreshToken();
        if (rt) await apiService.logout(rt);
        await storageService.clearAll();
      } catch (e) {
        console.error(e);
      } finally {
        await logout();
        router.replace('/(auth)/login' as any);
      }
    };

    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
      { text: 'Không', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: performLogout },
    ]);
  };

  const regionLabel = REGION_OPTIONS.find(r => r.value === (profileData?.region || '').toUpperCase())?.label || 'Chưa chọn';
  const avatarUri = profileData?.avatar_url || profileData?.avatarUrl;

  const totalStars = profileData?.totalStars ?? 0;
  const streak = profileData?.currentStreakDays ?? profileData?.streak ?? 0;
  const badgeCount = badges.length;

  const userRegionKey = (profileData?.region || user?.region || 'SOUTH').toUpperCase();
  let regionMeta = {
    bg: '#d1fae5', // default South (emerald)
    text: '#047857',
    border: '#a7f3d0',
    icon: 'leaf-outline' as any,
  };
  if (userRegionKey === 'NORTH') {
    regionMeta = {
      bg: '#e0f2fe', // sky blue
      text: '#0369a1',
      border: '#bae6fd',
      icon: 'business-outline' as any,
    };
  } else if (userRegionKey === 'CENTRAL') {
    regionMeta = {
      bg: '#fef3c7', // amber
      text: '#b45309',
      border: '#fde68a',
      icon: 'home-outline' as any,
    };
  }

  return (
    <View style={ps.container}>
      <SafeAreaView style={ps.safeArea} edges={['top', 'left', 'right']}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#grid)" /></Svg>
        </View>

        {/* Header */}
        <View style={ps.header}>
          <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={ps.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={ps.headerTitle}>Hồ Sơ Của Tôi</Text>
            <Text style={ps.headerSub}>Quản lý thông tin cá nhân</Text>
          </View>
          {!isEditing && (
            <Pressable onPress={() => setIsEditing(true)} style={[ps.backBtn, { backgroundColor: '#FFF7ED' }]}>
              <DoodleIcon name="pencil-outline" size={18} color="#F97316" />
            </Pressable>
          )}
        </View>

        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <DoodleLoading message="Đang tải hồ sơ..." />
          </View>
        ) : (
          <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProfile(); }} tintColor={COLORS.primary} />}>

            {/* Avatar Card */}
            <View style={ps.avatarCard}>
              <View style={ps.avatarWrapper}>
                <Avatar
                  uri={avatarUri}
                  name={profileData?.fullName || profileData?.username}
                  size={84}
                  borderRadius={26}
                  style={ps.avatarBg}
                />
                {isEditing && (
                  <View style={ps.editAvatarBadge}>
                    <DoodleIcon name="camera" size={14} color="white" />
                  </View>
                )}
              </View>
              <Text style={ps.userName}>{profileData?.fullName || profileData?.username || 'Học viên'}</Text>
              <View style={ps.chipRow}>
                <View style={[ps.chip, { backgroundColor: regionMeta.bg, borderColor: regionMeta.border }]}>
                  <DoodleIcon name={regionMeta.icon} size={12} color={regionMeta.text} />
                  <Text style={[ps.chipText, { color: regionMeta.text }]}>{regionLabel}</Text>
                </View>
                <View style={[ps.chip, { backgroundColor: '#f3e8ff', borderColor: '#e9d5ff' }]}>
                  <DoodleIcon name="school-outline" size={12} color="#6b21a8" />
                  <Text style={[ps.chipText, { color: '#6b21a8' }]}>HỌC VIÊN</Text>
                </View>
              </View>
            </View>

            {/* Stats Row */}
            <View style={ps.statsGrid}>
              <View style={[ps.statCard, { backgroundColor: '#fffdf5' }]}>
                <DoodleIcon name="star" size={24} color="#F59E0B" />
                <Text style={ps.statVal}>{totalStars}</Text>
                <Text style={ps.statLabel}>TỔNG SAO</Text>
              </View>
              <View style={[ps.statCard, { backgroundColor: '#fff7ed' }]}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>🔥</Text>
                <Text style={ps.statVal}>{streak}</Text>
                <Text style={ps.statLabel}>CHUỖI</Text>
              </View>
              <View style={[ps.statCard, { backgroundColor: '#f0f9ff' }]}>
                <DoodleIcon name="trophy" size={24} color="#0284c7" />
                <Text style={ps.statVal}>{badgeCount}</Text>
                <Text style={ps.statLabel}>HUY HIỆU</Text>
              </View>
            </View>

            {/* Edit Form */}
            {isEditing ? (
              <View style={ps.formCard}>
                <View style={ps.infoCardHeader}>
                  <DoodleIcon name="pencil-sharp" size={16} color={COLORS.secondary} />
                  <Text style={ps.formTitle}>CHỈNH SỬA HỒ SƠ</Text>
                </View>

                <View style={ps.field}>
                  <Text style={ps.fieldLabel}>HỌ VÀ TÊN</Text>
                  <TextInput value={formData.fullName} onChangeText={v => setFormData(f => ({ ...f, fullName: v }))} style={ps.input} placeholder="Nhập họ và tên..." />
                </View>

                <View style={ps.field}>
                  <Text style={ps.fieldLabel}>SỐ ĐIỆN THOẠI</Text>
                  <TextInput value={formData.phone} onChangeText={v => setFormData(f => ({ ...f, phone: v }))} style={ps.input} placeholder="Nhập số điện thoại..." keyboardType="phone-pad" />
                </View>

                <View style={ps.field}>
                  <Text style={ps.fieldLabel}>VÙNG MIỀN CỦA BẠN</Text>
                  <View style={ps.regionPicker}>
                    {REGION_OPTIONS.map(opt => (
                      <Pressable key={opt.value} onPress={() => setFormData(f => ({ ...f, region: opt.value }))}
                        style={[ps.regionOption, formData.region.toUpperCase() === opt.value && { backgroundColor: opt.color + '15', borderColor: opt.color }]}>
                        <DoodleIcon name={opt.icon} size={14} color={formData.region.toUpperCase() === opt.value ? opt.color : COLORS.textSecondary} />
                        <Text style={[ps.regionOptionText, formData.region.toUpperCase() === opt.value && { color: opt.color }]}>{opt.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  <Pressable onPress={() => setIsEditing(false)} style={[ps.btn, ps.cancelBtn]}>
                    <Text style={ps.cancelBtnText}>Hủy</Text>
                  </Pressable>
                  <Pressable onPress={handleSave} disabled={saving} style={[ps.btn, ps.saveBtn, { flex: 2 }]}>
                    {saving ? <ActivityIndicator color="white" size="small" /> : <Text style={ps.saveBtnText}>Lưu thay đổi</Text>}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={ps.infoCard}>
                <View style={ps.infoCardHeader}>
                  <DoodleIcon name="person-outline" size={16} color={COLORS.secondary} />
                  <Text style={ps.infoTitle}>THÔNG TIN CÁ NHÂN</Text>
                </View>
                {[
                  { label: 'HỌ VÀ TÊN', val: profileData?.fullName || 'Chưa cập nhật', icon: 'person-outline' as const, bg: '#e0f2fe', color: '#0369a1' },
                  { label: 'EMAIL', val: profileData?.email || 'Chưa cập nhật', icon: 'mail-outline' as const, bg: '#fef3c7', color: '#b45309' },
                  { label: 'SỐ ĐIỆN THOẠI', val: profileData?.phone || 'Chưa cập nhật', icon: 'call-outline' as const, bg: '#d1fae5', color: '#047857' },
                  { label: 'VÙNG MIỀN', val: regionLabel, icon: 'location-outline' as const, bg: '#f3e8ff', color: '#6b21a8' },
                ].map(item => (
                  <View key={item.label} style={ps.infoRow}>
                    <View style={[ps.infoIcon, { backgroundColor: item.bg, borderColor: COLORS.border }]}><DoodleIcon name={item.icon} size={16} color={item.color} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={ps.infoLabel}>{item.label}</Text>
                      <Text style={ps.infoVal}>{item.val}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Quick Actions */}
            <View style={ps.actionsList}>
              <Pressable style={({ pressed }) => [ps.actionRow, pressed && { backgroundColor: '#F8FAFC' }]} onPress={() => router.push('/achievements' as any)}>
                <View style={[ps.actionIcon, { backgroundColor: '#FEFCE8', borderColor: COLORS.border }]}><DoodleIcon name="trophy-outline" size={18} color="#D97706" /></View>
                <Text style={ps.actionText}>Thành tựu & Huy hiệu</Text>
                <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </Pressable>
              
              <Pressable style={({ pressed }) => [ps.actionRow, pressed && { backgroundColor: '#F8FAFC' }]} onPress={() => router.push('/friends' as any)}>
                <View style={[ps.actionIcon, { backgroundColor: '#EFF6FF', borderColor: COLORS.border }]}><DoodleIcon name="people-outline" size={18} color={COLORS.primary} /></View>
                <Text style={ps.actionText}>Bạn bè & Cộng đồng</Text>
                <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </Pressable>
              
              <Pressable style={({ pressed }) => [ps.actionRow, pressed && { backgroundColor: '#F8FAFC' }]} onPress={() => router.push('/leaderboard' as any)}>
                <View style={[ps.actionIcon, { backgroundColor: '#F5F3FF', borderColor: COLORS.border }]}><DoodleIcon name="medal-outline" size={18} color="#8B5CF6" /></View>
                <Text style={ps.actionText}>Bảng xếp hạng</Text>
                <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </Pressable>
              
              <Pressable style={({ pressed }) => [ps.actionRow, pressed && { backgroundColor: '#F8FAFC' }]} onPress={() => setShowChangePassword(true)}>
                <View style={[ps.actionIcon, { backgroundColor: '#FFFBEB', borderColor: COLORS.border }]}><DoodleIcon name="key-outline" size={18} color="#D97706" /></View>
                <Text style={ps.actionText}>Đổi mật khẩu</Text>
                <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </Pressable>

              <Pressable style={({ pressed }) => [ps.actionRow, pressed && { backgroundColor: '#F8FAFC' }]} onPress={() => router.push('/feedback' as any)}>
                <View style={[ps.actionIcon, { backgroundColor: '#ECFEFF', borderColor: COLORS.border }]}><DoodleIcon name="chatbubble-ellipses-outline" size={18} color="#06B6D4" /></View>
                <Text style={ps.actionText}>Gửi phản hồi ý kiến</Text>
                <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </Pressable>
              
              <Pressable style={({ pressed }) => [ps.actionRow, { borderColor: '#FCA5A5', borderBottomWidth: 0 }, pressed && { backgroundColor: '#FFF5F5' }]} onPress={handleLogout}>
                <View style={[ps.actionIcon, { backgroundColor: '#FFF5F5', borderColor: '#EF4444' }]}><DoodleIcon name="log-out-outline" size={18} color="#EF4444" /></View>
                <Text style={[ps.actionText, { color: '#EF4444' }]}>Đăng xuất</Text>
                <DoodleIcon name="chevron-forward" size={16} color="#EF4444" />
              </Pressable>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Change Password Modal */}
      <Modal visible={showChangePassword} transparent animationType="fade">
        <View style={ps.modalOverlay}>
          <View style={ps.modalContent}>
            <View style={ps.modalHeader}>
              <View style={ps.modalHeaderLeft}>
                <DoodleIcon name="key-outline" size={20} color={COLORS.primary} />
                <Text style={ps.modalTitle}>ĐỔI MẬT KHẨU</Text>
              </View>
              <Pressable onPress={closeChangePasswordModal} style={ps.closeModalBtn}>
                <DoodleIcon name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={ps.field}>
              <Text style={ps.fieldLabel}>MẬT KHẨU CŨ</Text>
              <View style={ps.passwordInputContainer}>
                <TextInput
                  value={passwordForm.oldPassword}
                  onChangeText={v => setPasswordForm(f => ({ ...f, oldPassword: v }))}
                  style={ps.passwordInput}
                  placeholder="Nhập mật khẩu cũ..."
                  secureTextEntry={secureOldPassword}
                />
                <Pressable onPress={() => setSecureOldPassword(!secureOldPassword)} style={ps.eyeBtn}>
                  <DoodleIcon name={secureOldPassword ? "eye-off-outline" : "eye-outline"} size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={ps.field}>
              <Text style={ps.fieldLabel}>MẬT KHẨU MỚI</Text>
              <View style={ps.passwordInputContainer}>
                <TextInput
                  value={passwordForm.newPassword}
                  onChangeText={v => setPasswordForm(f => ({ ...f, newPassword: v }))}
                  style={ps.passwordInput}
                  placeholder="Mật khẩu mới (ít nhất 8 ký tự)..."
                  secureTextEntry={secureNewPassword}
                />
                <Pressable onPress={() => setSecureNewPassword(!secureNewPassword)} style={ps.eyeBtn}>
                  <DoodleIcon name={secureNewPassword ? "eye-off-outline" : "eye-outline"} size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={ps.field}>
              <Text style={ps.fieldLabel}>XÁC NHẬN MẬT KHẨU MỚI</Text>
              <View style={ps.passwordInputContainer}>
                <TextInput
                  value={passwordForm.confirmPassword}
                  onChangeText={v => setPasswordForm(f => ({ ...f, confirmPassword: v }))}
                  style={ps.passwordInput}
                  placeholder="Nhập lại mật khẩu mới..."
                  secureTextEntry={secureConfirmPassword}
                />
                <Pressable onPress={() => setSecureConfirmPassword(!secureConfirmPassword)} style={ps.eyeBtn}>
                  <DoodleIcon name={secureConfirmPassword ? "eye-off-outline" : "eye-outline"} size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Pressable onPress={closeChangePasswordModal} style={[ps.btn, ps.cancelBtn]}>
                <Text style={ps.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable onPress={handleChangePassword} disabled={changingPassword} style={[ps.btn, ps.saveBtn, { flex: 2 }]}>
                {changingPassword ? <ActivityIndicator color="white" size="small" /> : <Text style={ps.saveBtnText}>Đổi mật khẩu</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const ps = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  scroll: { padding: 16, paddingBottom: 40, gap: 16 },
  avatarCard: { backgroundColor: '#FFFDF9', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 24, alignItems: 'center', gap: 6, shadowColor: COLORS.border, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  avatarWrapper: { position: 'relative' },
  avatarBg: { width: 84, height: 84, borderRadius: 26, backgroundColor: 'white', borderWidth: 2.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 32, fontWeight: '900', color: COLORS.primary },
  editAvatarBadge: { position: 'absolute', bottom: -4, right: -4, width: 26, height: 26, borderRadius: 8, backgroundColor: '#F97316', borderWidth: 2, borderColor: 'white', alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 22, fontWeight: '900', color: COLORS.secondary, marginTop: 6 },
  userHandle: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 5 },
  chipText: { fontSize: 10, fontWeight: '900' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, width: '100%' },
  statCard: { flex: 1, borderRadius: 18, borderWidth: 2.5, borderColor: COLORS.border, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', gap: 4, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  statVal: { fontSize: 20, fontWeight: '900', color: COLORS.text, marginTop: 4 },
  statLabel: { fontSize: 8, fontWeight: '900', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  formCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 16, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, gap: 14 },
  formTitle: { fontSize: 12, fontWeight: '900', color: COLORS.secondary, letterSpacing: 1 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 9, fontWeight: '900', color: COLORS.textSecondary, letterSpacing: 1 },
  input: { height: 44, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, paddingHorizontal: 12, fontSize: 13, fontWeight: '700', color: COLORS.text },
  regionPicker: { flexDirection: 'row', gap: 6 },
  regionOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, backgroundColor: 'white' },
  regionOptionText: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary },
  btn: { flex: 1, height: 46, borderRadius: 14, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  cancelBtn: { backgroundColor: 'white' },
  cancelBtnText: { fontSize: 13, fontWeight: '900', color: COLORS.text },
  saveBtn: { backgroundColor: COLORS.primary },
  saveBtnText: { fontSize: 13, fontWeight: '900', color: 'white' },
  infoCard: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 16, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, gap: 12 },
  infoCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  infoTitle: { fontSize: 12, fontWeight: '900', color: COLORS.secondary, letterSpacing: 1 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1.5, borderBottomColor: '#F1F5F9' },
  infoIcon: { width: 36, height: 36, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: 8, fontWeight: '900', color: COLORS.textSecondary, letterSpacing: 0.5 },
  infoVal: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  actionsList: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, overflow: 'hidden', shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderBottomWidth: 1.5, borderBottomColor: COLORS.border },
  actionIcon: { width: 36, height: 36, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  actionText: { flex: 1, fontSize: 13, fontWeight: '900', color: COLORS.text },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: 'white', borderRadius: 24, borderWidth: 2.5, borderColor: COLORS.border, padding: 20, width: '100%', maxWidth: 360, gap: 14, shadowColor: COLORS.border, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1.5, borderBottomColor: COLORS.border, paddingBottom: 10, marginBottom: 4 },
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  modalTitle: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginLeft: 8 },
  closeModalBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.border },
  passwordInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, paddingRight: 12 },
  passwordInput: { flex: 1, height: 40, paddingHorizontal: 12, fontSize: 13, fontWeight: '700', color: COLORS.text },
  eyeBtn: { padding: 4, alignItems: 'center', justifyContent: 'center' },
});
