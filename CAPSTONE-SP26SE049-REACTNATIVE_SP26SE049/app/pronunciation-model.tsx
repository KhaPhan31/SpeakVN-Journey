import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import MouthViseme, { useWordAnimation, textToVisemeKeys } from '@/components/ui/MouthViseme';
import type { FaceType } from '@/components/ui/MouthViseme';
import Model3DViewer from '@/components/ui/Model3DViewer';
import { apiService } from '@/services/api';
import { audioService } from '@/services/audio';

const { width } = Dimensions.get('window');

const SOUND_GROUPS = [
  ['N', 'L'],
  ['S', 'X'],
  ['D', 'GI', 'R'],
  ['TR', 'CH'],
];

const SOUND_INFO: Record<
  string,
  { title: string; desc: string; tip: string; region: string; regionError: string }
> = {
  'N': {
    title: 'Âm "N" — Phụ Âm Mũi',
    desc: 'Đầu lưỡi chạm ngạc cứng, hơi ra đằng mũi',
    tip: 'Để phát âm chữ "N" chuẩn, đầu lưỡi đặt vào vòm miệng cứng, luồng khí sẽ bị chặn lại ở miệng và thoát ra bằng đường mũi.',
    region: 'Miền Bắc',
    regionError: 'Hay mắc lỗi phát âm lẫn lộn thành "L".',
  },
  'L': {
    title: 'Âm "L" — Phụ Âm Đầu Lưỡi',
    desc: 'Đặt đầu lưỡi chạm vào nướu trên rồi bật ra',
    tip: 'Để phát âm chữ "L" chuẩn, hãy đặt đầu lưỡi nhẹ nhàng chạm vào phần nướu phía sau răng cửa trên, rồi bật lưỡi xuống dứt khoát.',
    region: 'Miền Bắc',
    regionError: 'Dễ nói ngọng thành âm "N".',
  },
  'S': {
    title: 'Âm "S" — Phụ Âm Đầu Lưỡi Uốn',
    desc: 'Đầu lưỡi uốn cong về hậu ngạc, xát mạnh hơi',
    tip: 'Phát âm "S" cần uốn cong đầu lưỡi lên phía ngạc cứng nhưng không chạm hẳn, để luồng hơi đi qua khe hở tạo thành âm xát mạnh (âm s- nặng).',
    region: 'Miền Trung',
    regionError: 'Hay nhầm lẫn và đổi chỗ giữa "S" và "X".',
  },
  'X': {
    title: 'Âm "X" — Phụ Âm Đầu Lưỡi Phẳng',
    desc: 'Mặt lưỡi tiếp cận ngạc cứng trước, xát nhẹ',
    tip: 'Phát âm "X" bằng cách duỗi tự nhiên mặt lưỡi, luồng hơi đi ra nhẹ nhàng, không uốn cong lưỡi (âm x- nhẹ).',
    region: 'Miền Trung',
    regionError: 'Hay nhầm lẫn và đổi chỗ giữa "S" và "X".',
  },
  'D': {
    title: 'Âm "D" — Phụ Âm Mặt Lưỡi',
    desc: 'Mặt lưỡi tiếp cận ngạc, xát nhẹ có rung thanh',
    tip: 'Phát âm chữ "D" bằng cách đưa phần trước mặt lưỡi sát ngạc cứng, đẩy luồng hơi ra xát nhẹ, dây thanh rung.',
    region: 'Miền Nam',
    regionError: 'Thường phát âm sai thành "R" hoặc "GI".',
  },
  'GI': {
    title: 'Âm "GI" — Phụ Âm Mặt Lưỡi Xát',
    desc: 'Mặt lưỡi hơi nâng, xát nhẹ ở ngạc cứng',
    tip: 'Trong ngôn ngữ hiện đại, "GI" có khẩu hình mô phỏng gần giống như âm "D", xát nhẹ qua mặt lưỡi.',
    region: 'Miền Nam',
    regionError: 'Thường phát âm gần giống với "D" hoặc "Y".',
  },
  'R': {
    title: 'Âm "R" — Phụ Âm Đầu Lưỡi Rung',
    desc: 'Đầu lưỡi uốn cong và rung mạnh luồng hơi',
    tip: 'Để phát âm chuẩn "R", uốn đầu lưỡi lên sát ngạc cứng, đẩy khí ra làm rung đầu lưỡi tạo thành âm xát rung cực mạnh.',
    region: 'Miền Nam',
    regionError: 'Ít khi uốn lưỡi, thường đọc nhẹ thành "D" hoặc "Y".',
  },
  'TR': {
    title: 'Âm "TR" — Phụ Âm Đầu Lưỡi Cuộn',
    desc: 'Đầu lưỡi uốn lên chạm ngạc cứng rồi bật mạnh',
    tip: 'Phát âm "TR" yêu cầu uốn cong đầu lưỡi lên chạm vào vòm ngạc cứng, sau đó bật thật mạnh luồng hơi ra ngoài.',
    region: 'Miền Trung',
    regionError: 'Dễ nhầm lẫn và đọc thành âm "CH".',
  },
  'CH': {
    title: 'Âm "CH" — Phụ Âm Mặt Lưỡi',
    desc: 'Mặt lưỡi nâng lên chạm ngạc cứng, bật hơi',
    tip: 'Khi phát âm "CH", mặt lưỡi nâng cao chạm vào phần ngạc cứng, sau đó hạ xuống và xát mạnh luồng hơi ra ngoài không làm rung dây thanh.',
    region: 'Miền Trung',
    regionError: 'Hay nhầm lẫn và đọc thành âm "TR".',
  },
};

export default function PronunciationModelScreen() {
  const router = useRouter();
  const [activeSound, setActiveSound] = useState<string>('N');
  const [viewMode, setViewMode] = useState<'2d' | 'glb'>('2d');
  const [show3DWarning, setShow3DWarning] = useState(false);
  const [accepted3D, setAccepted3D] = useState(false);
  const modelViewerRef = React.useRef<any>(null);
  const { currentViseme, isPlaying, playWord, stop } =
    useWordAnimation();
  const [manualViseme, setManualViseme] = useState('rest');

  const displayViseme = isPlaying ? currentViseme : manualViseme;

  const playRegionalTTS = async (text: string) => {
    try {
      const res = await apiService.getTTS(text, 'banmai');
      if (res.success && res.data) {
        const data = res.data;
        if (data.async) {
          await audioService.playSound(data.async);
        }
      }
    } catch (err) {
      console.error('[PronunciationModelScreen] TTS failed:', err);
    }
  };

  const handleSoundSelect = useCallback(
    (sound: string) => {
      if (isPlaying) return;
      setActiveSound(sound);
      setManualViseme(sound.toLowerCase());
    },
    [isPlaying]
  );

  const renderFormattedTip = (tip: string, sound: string) => {
    const target = `"${sound}"`;
    if (!tip.includes(target)) {
      return <Text style={s.tipText}>{tip}</Text>;
    }
    const parts = tip.split(target);
    return (
      <Text style={s.tipText}>
        {parts[0]}
        <Text style={s.tipHighlight}>{target}</Text>
        {parts[1]}
      </Text>
    );
  };

  return (
    <View style={s.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={s.safeArea} edges={['top', 'left', 'right']}>
        {/* Background Grid Pattern */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <Path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke={COLORS.border}
                  strokeWidth="0.5"
                  opacity="0.1"
                />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#grid)" />
          </Svg>
        </View>

        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <DoodleIcon name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <View style={s.headerIcon}>
            <DoodleIcon name="volume-high" size={22} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Mô Hình Phát Âm</Text>
            <Text style={s.headerSub}>Khám phá cơ chế tạo âm tiếng Việt sinh động</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* SVG Viewport */}
          <View style={s.viewportContainer}>
            <View style={s.viewportHeader}>
              <View style={s.dotsContainer}>
                <View style={[s.dot, { backgroundColor: '#F87171' }]} />
                <View style={[s.dot, { backgroundColor: '#FBBF24' }]} />
                <View style={[s.dot, { backgroundColor: '#34D399' }]} />
              </View>
              <Text style={s.viewportTitle}>Pronunciation View</Text>
              <View style={s.statusBadge}>
                <Text style={s.statusBadgeText}>
                  {isPlaying ? `ĐANG PHÁT: ${activeSound}` : `ÂM: ${activeSound}`}
                </Text>
              </View>
            </View>

            {/* 2D / 3D Mode Toggle — 2 buttons */}
            <View style={s.modeToggleRow}>
              <Pressable
                onPress={() => setViewMode('2d')}
                style={[
                  s.modeToggleBtn,
                  viewMode === '2d' ? s.modeToggleBtnActive2d : s.modeToggleBtnInactive,
                ]}
              >
                <DoodleIcon
                  name="person"
                  size={12}
                  color={viewMode === '2d' ? 'white' : '#94A3B8'}
                />
                <Text
                  style={[
                    s.modeToggleText,
                    viewMode === '2d' ? s.modeToggleTextActive : s.modeToggleTextInactive,
                  ]}
                >
                  2D
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (accepted3D) {
                    setViewMode('glb');
                  } else {
                    setShow3DWarning(true);
                  }
                }}
                style={[
                  s.modeToggleBtn,
                  viewMode === 'glb' ? s.modeToggleBtnActive3d : s.modeToggleBtnInactive,
                ]}
              >
                <DoodleIcon
                  name="cube"
                  size={12}
                  color={viewMode === 'glb' ? 'white' : '#94A3B8'}
                />
                <Text
                  style={[
                    s.modeToggleText,
                    viewMode === 'glb' ? s.modeToggleTextActive : s.modeToggleTextInactive,
                  ]}
                >
                  3D Model
                </Text>
              </Pressable>
            </View>

            {viewMode === '2d' ? (
              <View style={s.viewportContent}>
                <View style={s.actionControlsOverlay}>
                  <Pressable
                    style={[s.playAnimBtn, isPlaying && { backgroundColor: '#EF4444', borderColor: '#DC2626' }]}
                    onPress={() => {
                      if (isPlaying) {
                        stop();
                      } else {
                        playRegionalTTS(activeSound.toLowerCase());
                        playWord(activeSound.toLowerCase(), 400);
                      }
                    }}
                  >
                    <DoodleIcon name={isPlaying ? 'pause' : 'play'} size={14} color="white" />
                    <Text style={s.playAnimBtnText}>{isPlaying ? 'DỪNG' : 'PHÁT HOẠT ẢNH'}</Text>
                  </Pressable>
                </View>

                <MouthViseme
                  viseme={displayViseme}
                  faceType="child"
                  style={s.mouthViseme}
                />
                {false && (
                  <View style={s.phonemeLabel}>
                    <Text style={s.phonemeLabelText}>{currentViseme}</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={s.viewportGlb}>
                <View style={s.actionControlsOverlay}>
                  <Pressable
                    style={s.playAnimBtn}
                    onPress={() => {
                      if (modelViewerRef.current) {
                        modelViewerRef.current.playAnimation();
                        playRegionalTTS(activeSound.toLowerCase());
                      }
                    }}
                  >
                    <DoodleIcon name="play" size={14} color="white" />
                    <Text style={s.playAnimBtnText}>PHÁT HOẠT ẢNH</Text>
                  </Pressable>
                </View>

                <Model3DViewer
                  ref={modelViewerRef}
                  style={{ flex: 1 }}
                  autoRotate={true}
                  animationName={activeSound}
                />
              </View>
            )}


          </View>

          {/* Sound Selection Grid */}
          <View style={s.sectionHeader}>
            <Text style={s.sectionLabel}>Chọn âm tiết</Text>
          </View>
          <View style={s.soundGrid}>
            {SOUND_GROUPS.flat().map((sound) => (
              <Pressable
                key={sound}
                onPress={() => handleSoundSelect(sound)}
                style={[
                  s.soundBtn,
                  activeSound === sound ? s.soundBtnActive : s.soundBtnInactive,
                ]}
              >
                <Text
                  style={[
                    s.soundBtnText,
                    activeSound === sound ? s.soundBtnTextActive : s.soundBtnTextInactive,
                  ]}
                >
                  {sound}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Information Card */}
          <View style={s.infoCard}>
            <View style={s.infoTitleRow}>
              <View style={s.infoIconContainer}>
                <Text style={s.infoIconText}>{activeSound}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.infoCardTitle}>{SOUND_INFO[activeSound].title}</Text>
                <Text style={s.infoCardDesc}>{SOUND_INFO[activeSound].desc}</Text>
              </View>
            </View>

            <View style={s.warningBox}>
              <View style={s.warningHeader}>
                <DoodleIcon name="warning" size={14} color="#DC2626" />
                <Text style={s.warningTitle}>
                  Lưu ý lỗi {SOUND_INFO[activeSound].region}
                </Text>
              </View>
              <Text style={s.warningText}>{SOUND_INFO[activeSound].regionError}</Text>
            </View>
          </View>

          {/* Expert Tip Card */}
          <View style={s.tipCard}>
            <View style={s.tipHeaderRow}>
              <View style={s.tipIconContainer}>
                <DoodleIcon name="bulb" size={18} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={s.tipTitleBadgeRow}>
                  <Text style={s.tipTitle}>Mẹo phát âm</Text>
                  <View style={s.tipBadge}>
                    <Text style={s.tipBadgeText}>Chuyên gia</Text>
                  </View>
                </View>
                {renderFormattedTip(SOUND_INFO[activeSound].tip, activeSound)}
              </View>
            </View>
          </View>
        </ScrollView>

        {/* 3D Warning Modal */}
        {show3DWarning && (
          <View style={s.modalOverlay}>
            <View style={s.modalContent}>
              <View style={s.modalHeader}>
                <View style={s.modalIconWrapper}>
                  <DoodleIcon name="eye" size={28} color="#F59E0B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.modalTitle}>Chú ý nội dung</Text>
                  <Text style={s.modalSubtitle}>CẢNH BÁO HÌNH ẢNH</Text>
                </View>
                <Pressable onPress={() => setShow3DWarning(false)} style={s.modalCloseBtn}>
                  <DoodleIcon name="close" size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <View style={s.modalWarningBoxMain}>
                <Text style={s.modalWarningTextMain}>Mô hình 3D hiển thị cấu trúc giải phẫu bên trong khoang miệng và lưỡi một cách chi tiết.</Text>
                <Text style={s.modalWarningTextSub}>Hình ảnh có thể gây khó chịu cho một số người xem nhạy cảm. Bạn có muốn tiếp tục xem không?</Text>
              </View>

              <View style={s.modalActions}>
                <Pressable onPress={() => setShow3DWarning(false)} style={[s.modalBtn, s.modalBtnCancel]}>
                  <Text style={s.modalBtnCancelText}>Không, quay lại</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setAccepted3D(true);
                    setShow3DWarning(false);
                    setViewMode('glb');
                  }}
                  style={[s.modalBtn, s.modalBtnConfirm]}
                >
                  <Text style={s.modalBtnConfirmText}>Đồng ý, xem tiếp</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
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
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  backBtn: {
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
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  viewportContainer: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    overflow: 'hidden',
  },
  viewportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 2,
    borderColor: COLORS.border,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  viewportTitle: {
    fontSize: 9,
    fontWeight: '900',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  statusBadge: {
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.primary,
  },
  modeToggleRow: {
    flexDirection: 'row',
    margin: 10,
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 4,
  },
  modeToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
  },
  modeToggleBtnActive2d: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.border,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  modeToggleBtnActive3d: {
    backgroundColor: '#7C3AED',
    shadowColor: COLORS.border,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  modeToggleBtnInactive: {
    backgroundColor: 'transparent',
  },
  modeToggleText: {
    fontSize: 11,
    fontWeight: '900',
  },
  modeToggleTextActive: {
    color: 'white',
  },
  modeToggleTextInactive: {
    color: '#94A3B8',
  },
  viewportContent: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFBEB',
    position: 'relative',
  },
  mouthViseme: {
    width: 250,
    height: 250,
  },
  viewportGlb: {
    height: 300,
    position: 'relative',
  },
  actionControlsOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
  },
  playAnimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 6,
  },
  playAnimBtnText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  phonemeLabelGlb: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  phonemeLabel: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  phonemeLabelText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  charSelectorContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  faceSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  faceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 4,
  },
  faceBtnActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  faceBtnInactive: {
    backgroundColor: '#F8FAFC',
  },
  faceBtnEmoji: {
    fontSize: 14,
  },
  faceBtnLabel: {
    fontSize: 11,
    fontWeight: '900',
  },
  faceBtnLabelActive: {
    color: 'white',
  },
  faceBtnLabelInactive: {
    color: COLORS.textSecondary,
  },
  inputSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: '#FBF6EF',
    color: COLORS.text,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 6,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  playBtnPlay: {
    backgroundColor: COLORS.primary,
  },
  playBtnStop: {
    backgroundColor: '#EF4444',
  },
  playBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: 'white',
  },
  resetBtn: {
    width: 44,
    height: 44,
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
  phonemesContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 6,
  },
  phonemeLabelHeader: {
    fontSize: 9,
    fontWeight: '900',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  phonemeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  phonemeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  phonemeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  phonemeChipPassed: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  phonemeChipPending: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  phonemeChipText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  phonemeChipTextActive: {
    color: 'white',
  },
  phonemeChipTextPassed: {
    color: '#059669',
  },
  exampleSection: {
    padding: 16,
    gap: 8,
  },
  exampleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exampleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: 'white',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  exampleBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.secondary,
  },
  sectionHeader: {
    marginTop: 8,
  },
  soundGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  soundBtn: {
    width: '31.3%',
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  soundBtnActive: {
    backgroundColor: COLORS.primary,
  },
  soundBtnInactive: {
    backgroundColor: 'white',
  },
  soundBtnText: {
    fontSize: 14,
    fontWeight: '900',
  },
  soundBtnTextActive: {
    color: 'white',
  },
  soundBtnTextInactive: {
    color: COLORS.textSecondary,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  infoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: '#FBF6EF',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
  },
  infoIconText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    fontStyle: 'italic',
  },
  infoCardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  infoCardDesc: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  warningBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  warningTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#DC2626',
    textTransform: 'uppercase',
  },
  warningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
    lineHeight: 16,
  },
  tipCard: {
    backgroundColor: 'rgba(73, 182, 229, 0.1)',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
    padding: 16,
  },
  tipHeaderRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  tipIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTitleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  tipTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.text,
    textTransform: 'uppercase',
  },
  tipBadge: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tipBadgeText: {
    fontSize: 7,
    fontWeight: '900',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  tipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
    lineHeight: 16,
  },
  tipHighlight: {
    color: COLORS.primary,
    fontWeight: '900',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    zIndex: 50,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderWidth: 3.5,
    borderColor: COLORS.border,
    borderRadius: 32,
    padding: 24,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    gap: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  modalIconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: '#FFFBEB',
    borderWidth: 2.5,
    borderColor: '#FCD34D',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  modalWarningBoxMain: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  modalWarningTextMain: {
    fontSize: 13,
    fontWeight: '900',
    color: '#92400E',
  },
  modalWarningTextSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
    lineHeight: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  modalBtnCancel: {
    backgroundColor: 'white',
    borderColor: COLORS.border,
  },
  modalBtnCancelText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.textSecondary,
  },
  modalBtnConfirm: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.border,
  },
  modalBtnConfirmText: {
    fontSize: 13,
    fontWeight: '900',
    color: 'white',
  },
}) as any;
