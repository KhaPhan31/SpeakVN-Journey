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
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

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
import { useGameStore } from '@/store/useGameStore';
import { User } from '@/types';
import { COLORS, API_ENDPOINTS } from '@/utils/constants';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const FACEBOOK_APP_ID = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? '';

export default function RegisterScreen() {
  const router = useRouter();
  const { setUser, initialize } = useGameStore();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password.trim() || !confirmPassword.trim() || !phone.trim()) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
      return;
    }

    // Full name length check
    if (username.trim().length < 2 || username.trim().length > 50) {
      Alert.alert('Lỗi', 'Họ tên phải từ 2 đến 50 ký tự');
      return;
    }

    // Email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Lỗi', 'Định dạng email không hợp lệ');
      return;
    }

    // Phone validation (digits only, 10 to 15 digits)
    if (!/^\d{10,15}$/.test(phone.trim())) {
      Alert.alert('Lỗi', 'Số điện thoại phải từ 10 đến 15 chữ số');
      return;
    }

    // Password validation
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

    // Confirm password check
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    
    try {
      const { apiService } = await import('@/services/api');
      const response = await apiService.register({
        email: email.trim(),
        password,
        fullName: username.trim(),
        phone: phone.trim(),
      });

      if (response.success) {
        Alert.alert(
          'Đăng ký thành công',
          'Đăng ký tài khoản thành công! Vui lòng kiểm tra email của bạn để lấy mã xác thực OTP.',
          [
            { 
              text: 'Xác thực ngay', 
              onPress: () => router.replace({ pathname: '/(auth)/verify-email', params: { email: email.trim() } }) 
            }
          ]
        );
      } else {
        Alert.alert('Lỗi đăng ký', response.error || 'Không thể đăng ký tài khoản');
      }
    } catch (error) {
      console.error('Register error:', error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi trong quá trình kết nối.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    router.back();
  };

  const handleSocialLogin = async (provider: string) => {
    setLoading(true);
    try {
      const { apiService } = await import('@/services/api');
      const { storageService } = await import('@/services/storage');

      let redirectUri = '';
      if (Platform.OS === 'web') {
        redirectUri = typeof window !== 'undefined' ? `${window.location.origin}/` : 'http://localhost:8081/';
      } else {
        redirectUri = Linking.createURL('/');
      }

      console.log('Using Redirect URI:', redirectUri);

      if (!GOOGLE_CLIENT_ID || !FACEBOOK_APP_ID) {
        Alert.alert('Lỗi cấu hình', 'Thiếu EXPO_PUBLIC_GOOGLE_CLIENT_ID hoặc EXPO_PUBLIC_FACEBOOK_APP_ID trong file .env');
        setLoading(false);
        return;
      }

      // Extract backend base domain/IP from API_ENDPOINTS.BASE_URL
      // e.g. "http://192.168.1.251:8082/api/v1" -> "http://192.168.1.251:8082/auth-redirect.html"
      const backendBase = API_ENDPOINTS.BASE_URL.replace(/\/api\/v1\/?$/, '');
      const proxyRedirectUri = `${backendBase}/auth-redirect.html`;
      console.log('Using Proxy Redirect URI:', proxyRedirectUri);

      let authUrl = '';
      if (provider === 'GOOGLE') {
        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=token&client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(proxyRedirectUri)}&state=${encodeURIComponent(redirectUri)}&scope=openid%20profile%20email`;
      } else {
        authUrl = `https://www.facebook.com/v19.0/dialog/oauth?response_type=token&client_id=${FACEBOOK_APP_ID}&redirect_uri=${encodeURIComponent(proxyRedirectUri)}&state=${encodeURIComponent(redirectUri)}&scope=email,public_profile`;
      }

      console.log('Opening auth Url:', authUrl);
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      console.log('Auth result:', result);

      if (result.type === 'success' && result.url) {
        const url = result.url;
        let token = '';
        const queryString = url.includes('#') ? url.split('#')[1] : url.split('?')[1];
        if (queryString) {
          const params = queryString.split('&');
          for (const param of params) {
            const [key, value] = param.split('=');
            if (key === 'access_token' || key === 'id_token' || key === 'token') {
              token = decodeURIComponent(value);
              break;
            }
          }
        }

        if (!token) {
          Alert.alert('Lỗi', 'Không thể lấy token xác thực từ nhà cung cấp.');
          setLoading(false);
          return;
        }

        console.log('Sending social login token to backend...');
        const response = await apiService.socialLogin(provider, token);

        if (response.success && response.data) {
          const { accessToken, refreshToken, user } = response.data;
          
          await storageService.saveTokens(accessToken, refreshToken);
          
          const userData: User = {
            id: user.id,
            username: user.fullName || user.username || 'Social User',
            email: user.email,
            avatar: user.avatarUrl || user.avatar_url || user.avatar,
            region: user.region,
            createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
          };

          await setUser(userData);
          await storageService.saveUser(userData);
          await initialize();
          
          router.replace('/(tabs)');
        } else {
          Alert.alert('Đăng nhập thất bại', response.error || 'Lỗi xác thực mạng xã hội với máy chủ.');
        }
      } else if (result.type === 'cancel') {
        console.log('User cancelled social login.');
      } else {
        Alert.alert(
          'Lỗi xác thực',
          `Vui lòng cấu hình Redirect URI sau trên trang quản lý nhà cung cấp ${provider}:\n\n${proxyRedirectUri}\n\n(Lưu ý: URI trên di động hiện tại của bạn là ${redirectUri})`
        );
      }
    } catch (error) {
      console.error('Social login error:', error);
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
        <View style={styles.decorBottomRight}>
          <Svg width="120" height="120" viewBox="0 0 120 120">
            <Circle 
              cx="60" 
              cy="60" 
              r="40" 
              stroke={COLORS.text} 
              strokeWidth="3" 
              strokeDasharray="10 5" 
              fill="none"
              opacity="0.1"
            />
            <Path 
              d="M40,60 L80,60 M60,40 L60,80" 
              stroke={COLORS.text} 
              strokeWidth="3" 
              opacity="0.1"
            />
          </Svg>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <DoodleIcon name="person-add" size={32} color="white" />
            </View>
            <Text style={styles.title}>ĐĂNG KÝ</Text>
            <Text style={styles.subtitle}>TẠO TÀI KHOẢN MỚI</Text>
          </View>

          <Card variant="doodle" style={styles.card}>
            <View style={styles.inputWrapper}>
              <DoodleIcon name="person-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="TÊN NGƯỜI DÙNG"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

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

            <View style={styles.inputWrapper}>
              <DoodleIcon name="call-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="SỐ ĐIỆN THOẠI"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

            <View style={styles.inputWrapper}>
              <DoodleIcon name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="MẬT KHẨU"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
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
                placeholder="NHẬP LẠI MẬT KHẨU"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!loading}
                placeholderTextColor={COLORS.textSecondary}
              />
              <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={{ padding: 4 }}>
                <DoodleIcon 
                  name={showConfirmPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color={COLORS.textSecondary} 
                />
              </Pressable>
            </View>

            <Button
              title={loading ? 'ĐANG ĐĂNG KÝ...' : 'ĐĂNG KÝ'}
              onPress={handleRegister}
              variant="doodle"
              disabled={loading}
              style={styles.registerButton}
            />

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>HOẶC ĐĂNG KÝ VỚI</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.socialContainer}>
              <Pressable 
                style={({ pressed }) => [
                  styles.socialButton,
                  pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
                ]}
                onPress={() => handleSocialLogin('GOOGLE')}
              >
                <DoodleIcon name="logo-google" size={20} color={COLORS.text} />
                <Text style={styles.socialButtonText}>GOOGLE</Text>
              </Pressable>
              <Pressable 
                style={({ pressed }) => [
                  styles.socialButton,
                  pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
                ]}
                onPress={() => handleSocialLogin('FACEBOOK')}
              >
                <DoodleIcon name="logo-facebook" size={20} color="#1877F2" />
                <Text style={styles.socialButtonText}>FACEBOOK</Text>
              </Pressable>
            </View>
          </Card>

          <Pressable style={styles.loginLink} onPress={handleBackToLogin}>
            <Text style={styles.loginLinkTextSmall}>ĐÃ CÓ TÀI KHOẢN?</Text>
            <Text style={styles.loginLinkTextLarge}>ĐĂNG NHẬP NGAY</Text>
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
  decorBottomRight: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    borderWidth: 3,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    // Simulate doodle shadow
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
    // Simulate doodle shadow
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
  registerButton: {
    width: '100%',
    marginTop: 8,
    marginBottom: 24,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: 9,
    fontWeight: '900',
    color: '#CBD5E1',
    letterSpacing: 2,
  },
  socialContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    // Simulate doodle shadow
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  socialButtonText: {
    marginLeft: 8,
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1,
  },
  loginLink: {
    marginTop: 32,
    alignItems: 'center',
  },
  loginLinkTextSmall: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  loginLinkTextLarge: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});

