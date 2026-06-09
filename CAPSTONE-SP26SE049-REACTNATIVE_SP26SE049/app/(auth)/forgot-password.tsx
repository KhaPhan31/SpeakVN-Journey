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
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { COLORS } from '@/utils/constants';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOTP = async () => {
    if (!email.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập địa chỉ email');
      return;
    }

    setLoading(true);
    try {
      const { apiService } = await import('@/services/api');
      const response = await apiService.forgotPassword(email.trim());

      if (response.success) {
        Alert.alert(
          'Thành công',
          'Mã OTP đặt lại mật khẩu đã được gửi về email của bạn!',
          [
            { 
              text: 'Đặt lại mật khẩu', 
              onPress: () => router.push({ pathname: '/(auth)/reset-password', params: { email: email.trim() } }) 
            }
          ]
        );
      } else {
        Alert.alert('Lỗi', response.error || 'Không thể yêu cầu đặt lại mật khẩu.');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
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
              <DoodleIcon name="key-outline" size={32} color="white" />
            </View>
            <Text style={styles.title}>QUÊN MẬT KHẨU</Text>
            <Text style={styles.subtitle}>YÊU CẦU ĐẶT LẠI MẬT KHẨU</Text>
          </View>

          <Card variant="doodle" style={styles.card}>
            <Text style={styles.infoText}>
              Nhập địa chỉ email đăng ký tài khoản của bạn để nhận mã xác nhận OTP đặt lại mật khẩu.
            </Text>

            <View style={styles.inputWrapper}>
              <DoodleIcon name="mail-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="ĐỊA CHỈ EMAIL"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

            <Button
              title={loading ? 'ĐANG GỬI YÊU CẦU...' : 'GỬI MÃ OTP'}
              onPress={handleRequestOTP}
              variant="doodle"
              disabled={loading}
              style={styles.actionButton}
            />
          </Card>

          <Pressable style={styles.loginLink} onPress={() => router.back()}>
            <DoodleIcon name="arrow-back-outline" size={16} color={COLORS.primary} style={{ marginRight: 4 }} />
            <Text style={styles.loginLinkText}>QUAY LẠI</Text>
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
    marginBottom: 20,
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
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  actionButton: {
    width: '100%',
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
