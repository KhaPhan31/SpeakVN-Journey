import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Switch,
} from 'react-native';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { COLORS } from '@/utils/constants';

interface RecordingConsentModalProps {
  visible: boolean;
  onDecide: (granted: boolean, remember: boolean) => void;
}

export function RecordingConsentModal({ visible, onDecide }: RecordingConsentModalProps) {
  const [remember, setRemember] = useState(false);

  const handleGrant = () => onDecide(true, remember);
  const handleDeny = () => onDecide(false, remember);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={s.overlay}>
        <View style={s.sheet}>
          {/* Icon */}
          <View style={s.iconWrapper}>
            <View style={s.iconAccent} />
            <View style={s.iconContainer}>
              <DoodleIcon name="mic" size={36} color={COLORS.primary} />
            </View>
          </View>

          {/* Title */}
          <Text style={s.title}>Quyền lưu trữ ghi âm</Text>
          <Text style={s.subtitle}>
            Hệ thống muốn lưu lại bản ghi âm của bạn để:
          </Text>

          {/* Bullet points */}
          <View style={s.bulletList}>
            <View style={s.bulletRow}>
              <View style={[s.bulletDot, { backgroundColor: '#10B981' }]} />
              <Text style={s.bulletText}>
                <Text style={s.bulletBold}>Nhận phản hồi chi tiết từ giảng viên</Text> qua Hộp thư cá nhân
              </Text>
            </View>
            <View style={s.bulletRow}>
              <View style={[s.bulletDot, { backgroundColor: '#10B981' }]} />
              <Text style={s.bulletText}>
                Giảng viên nghe lại phát âm của bạn và đưa ra nhận xét cụ thể
              </Text>
            </View>
          </View>

          <View style={s.divider} />

          <Text style={s.denyNote}>
            <Text style={s.denyNoteBold}>Nếu từ chối:</Text> Bạn vẫn được chấm điểm và nhận phản hồi từ AI, nhưng không có nhận xét từ giảng viên.
          </Text>

          {/* Remember toggle */}
          <View style={s.rememberRow}>
            <View style={s.rememberLeft}>
              <DoodleIcon name="time" size={14} color={COLORS.textSecondary} />
              <Text style={s.rememberText}>Ghi nhớ lựa chọn cho phiên này</Text>
            </View>
            <Switch
              value={remember}
              onValueChange={setRemember}
              trackColor={{ false: '#E5E7EB', true: COLORS.primary + '80' }}
              thumbColor={remember ? COLORS.primary : '#9CA3AF'}
            />
          </View>

          {/* Buttons */}
          <View style={s.btnRow}>
            <Pressable style={s.denyBtn} onPress={handleDeny}>
              <DoodleIcon name="close" size={16} color={COLORS.textSecondary} />
              <Text style={s.denyBtnText}>Từ chối</Text>
            </Pressable>

            <Pressable style={s.grantBtn} onPress={handleGrant}>
              <DoodleIcon name="checkmark" size={16} color="white" />
              <Text style={s.grantBtnText}>Đồng ý lưu trữ</Text>
            </Pressable>
          </View>

          <Text style={s.legalNote}>
            Dữ liệu được lưu trên hệ thống bảo mật Cloudinary và chỉ giảng viên của bạn có quyền truy cập.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    borderBottomWidth: 0,
    padding: 28,
    paddingBottom: 36,
    shadowColor: COLORS.border,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  iconWrapper: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    marginBottom: 18,
    position: 'relative',
  },
  iconAccent: {
    position: 'absolute',
    inset: 0,
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    transform: [{ rotate: '8deg' }],
  },
  iconContainer: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'white',
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  bulletList: {
    gap: 10,
    marginBottom: 16,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
    flexShrink: 0,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 20,
  },
  bulletBold: {
    fontWeight: '900',
  },
  divider: {
    height: 1.5,
    backgroundColor: COLORS.border,
    marginBottom: 14,
  },
  denyNote: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 18,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  denyNoteBold: {
    fontWeight: '900',
    color: COLORS.text,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0F9FF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary + '40',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 20,
  },
  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  rememberText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  denyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 50,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    backgroundColor: 'white',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  denyBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  grantBtn: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 50,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: COLORS.text,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.text,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  grantBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: 'white',
  },
  legalNote: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 15,
  },
});
