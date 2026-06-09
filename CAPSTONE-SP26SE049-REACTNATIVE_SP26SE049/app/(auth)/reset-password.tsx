import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  Pressable, 
  Alert, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView 
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { COLORS } from '@/utils/constants';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = (params.email as string) || '';

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert('Lỗi', 'Không tìm thấy địa chỉ email.');
      return;
    }
    if (code.trim().length !== 6) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ mã OTP 6 số.');
      return;
    }
    if (!password.trim() || !confirmPassword.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu mới.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    // Password validation rules
    if (password.length < 8) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 8 ký tự');
      return;
    }
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
    if (!hasUppercase || !hasLowercase || !hasDigit || !hasSpecial) {
      Alert.alert('Lỗi', 'Mật khẩu phải chứa ít nhất một chữ hoa, một chữ thường, một số và một ký tự đặc biệt');
      return;
    }

    setLoading(true);
    try {
      const { apiService } = await import('@/services/api');
      const response = await apiService.resetPassword(email, code.trim(), password);

      if (response.success) {
        Alert.alert(
          'Thành công',
          'Đặt lại mật khẩu thành công! Bạn có thể dùng mật khẩu mới để đăng nhập.',
          [
            { 
              text: 'Đăng nhập', 
              onPress: () => router.replace('/(auth)/login') 
            }
          ]
        );
      } else {
        Alert.alert('Đặt lại thất bại', response.error || 'Mã xác nhận không đúng hoặc đã hết hạn.');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi trong quá trình kết nối.');
    } finally {
      setLoading(false);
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
              <DoodleIcon name="shield-checkmark-outline" size={32} color="white" />
            </View>
            <Text style={styles.title}>ĐẶT LẠI MẬT KHẨU</Text>
            <Text style={styles.subtitle}>NHẬP MẬT KHẨU MỚI</Text>
          </View>

          <Card variant="doodle" style={styles.card}>
            <Text style={styles.infoText}>
              Nhập mã OTP đã được gửi đến email:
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

            <View style={styles.inputWrapper}>
              <DoodleIcon name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="MẬT KHẨU MỚI"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <DoodleIcon 
                  name={showPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color={COLORS.textSecondary} 
                />
              </Pressable>
            </View>

            <View style={styles.inputWrapper}>
              <DoodleIcon name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="XÁC NHẬN MẬT KHẨU MỚI"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

            <Button
              title={loading ? 'ĐANG CẬP NHẬT...' : 'ĐẶT LẠI MẬT KHẨU'}
              onPress={handleResetPassword}
              variant="doodle"
              disabled={loading || !email}
              style={styles.actionButton}
            />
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
    marginBottom: 16,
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
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  actionButton: {
    width: '100%',
    marginTop: 16,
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
