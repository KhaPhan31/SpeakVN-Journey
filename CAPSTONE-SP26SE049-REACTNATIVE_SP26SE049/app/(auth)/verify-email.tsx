import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  Pressable, 
  Alert, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect } from 'react';
import { COLORS } from '@/utils/constants';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

// Polyfill Alert.alert for Web platform
if (Platform.OS === 'web') {
  Alert.alert = (title: string, message?: string, buttons?: any[]) => {
    alert(`${title}${message ? '\n\n' + message : ''}`);
    if (buttons && buttons.length > 0) {
      const actionBtn = buttons.find(b => b.onPress) || buttons[0];
      if (actionBtn && actionBtn.onPress) {
        actionBtn.onPress();
      }
    }
  };
}

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = (params.email as string) || '';

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (!email) {
      Alert.alert('Lỗi', 'Không tìm thấy email cần xác thực.');
      return;
    }
    if (code.trim().length !== 6) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ mã OTP 6 số');
      return;
    }

    setLoading(true);
    try {
      const { apiService } = await import('@/services/api');
      const response = await apiService.verifyEmail(email, code.trim());

      if (response.success) {
        Alert.alert(
          'Thành công',
          'Xác thực email thành công! Bạn có thể đăng nhập ngay bây giờ.',
          [
            { 
              text: 'Đăng nhập', 
              onPress: () => router.replace('/(auth)/login') 
            }
          ]
        );
      } else {
        Alert.alert('Xác thực thất bại', response.error || 'Mã xác nhận không đúng hoặc đã hết hạn.');
      }
    } catch (error) {
      console.error('Verification error:', error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi trong quá trình kết nối.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      Alert.alert('Lỗi', 'Không tìm thấy email để gửi lại mã.');
      return;
    }

    setResending(true);
    try {
      const { apiService } = await import('@/services/api');
      const response = await apiService.resendVerification(email);

      if (response.success) {
        Alert.alert('Thành công', 'Đã gửi lại mã xác thực mới vào email của bạn!');
        setCountdown(60);
      } else {
        Alert.alert('Lỗi', response.error || 'Không thể gửi lại mã xác thực.');
      }
    } catch (error) {
      console.error('Resend error:', error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi trong quá trình kết nối.');
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        {/* Background Decorations */}
        <View style={styles.decorTopLeft}>
          <Svg width="100" height="100" viewBox="0 0 100 100">
            <Path 
              d="M20,50 Q35,20 50,50 T80,50" 
              stroke={COLORS.text} 
              strokeWidth="3" 
              fill="none" 
              opacity="0.1" 
            />
          </Svg>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <DoodleIcon name="mail-unread-outline" size={32} color="white" />
            </View>
            <Text style={styles.title}>XÁC THỰC</Text>
            <Text style={styles.subtitle}>KIỂM TRA HÒM THƯ CỦA BẠN</Text>
          </View>

          <Card variant="doodle" style={styles.card}>
            <Text style={styles.infoText}>
              Mã xác thực OTP đã được gửi đến địa chỉ email:
            </Text>
            <Text style={styles.emailHighlight}>{email || 'chưa có email'}</Text>

            <View style={styles.inputWrapper}>
              <DoodleIcon name="key-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="MÃ XÁC THỰC 6 SỐ"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

            <Button
              title={loading ? 'ĐANG XÁC THỰC...' : 'XÁC NHẬN'}
              onPress={handleVerify}
              variant="doodle"
              disabled={loading || !email}
              style={styles.verifyButton}
            />

            <View style={styles.resendWrapper}>
              <Pressable 
                onPress={handleResend} 
                disabled={countdown > 0 || resending || !email}
                style={({ pressed }) => [
                  styles.resendBtn,
                  pressed && { opacity: 0.7 }
                ]}
              >
                {resending ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginRight: 6 }} />
                ) : (
                  <DoodleIcon name="refresh-outline" size={16} color={countdown > 0 ? '#9CA3AF' : COLORS.primary} style={{ marginRight: 6 }} />
                )}
                <Text style={[styles.resendText, countdown > 0 && { color: '#9CA3AF' }]}>
                  {countdown > 0 ? `GỬI LẠI SAU ${countdown}S` : 'GỬI LẠI MÃ XÁC THỰC'}
                </Text>
              </Pressable>
            </View>
          </Card>

          <Pressable style={styles.loginLink} onPress={() => router.replace('/(auth)/login')}>
            <DoodleIcon name="arrow-back-outline" size={16} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.loginLinkText}>QUAY LẠI ĐĂNG NHẬP</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },
  decorTopLeft: {
    position: 'absolute',
    top: 20,
    left: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    paddingVertical: 24,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 8,
  },
  emailHighlight: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    marginBottom: 24,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 2,
  },
  verifyButton: {
    width: '100%',
    marginBottom: 24,
  },
  resendWrapper: {
    alignItems: 'center',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  resendText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  loginLink: {
    marginTop: 32,
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});
