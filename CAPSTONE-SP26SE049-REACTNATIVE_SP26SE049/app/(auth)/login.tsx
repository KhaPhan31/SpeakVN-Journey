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
import { useState, useEffect } from 'react';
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

export default function LoginScreen() {
  const router = useRouter();
  const { setUser, initialize } = useGameStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    loadSavedCredentials();
  }, []);

  const loadSavedCredentials = async () => {
    try {
      const { storageService } = await import('@/services/storage');
      const saved = await storageService.getCredentials();
      if (saved) {
        setEmail(saved.email);
        if (saved.password) {
          setPassword(saved.password);
          setRememberMe(true);
        }
      }
    } catch (error) {
      console.error('Error loading saved credentials:', error);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }

    setLoading(true);
    
    try {
      const { apiService } = await import('@/services/api');
      const { storageService } = await import('@/services/storage');
      
      const response = await apiService.login(email.trim(), password);
      
      if (response.success && response.data) {
        const { accessToken, refreshToken, user } = response.data;
        
        // Save tokens
        await storageService.saveTokens(accessToken, refreshToken);
        
        // Handle Remember Me
        if (rememberMe) {
          await storageService.saveCredentials({ email: email.trim(), password });
        } else {
          await storageService.removeCredentials();
        }

        // Map backend user to local User type
        const userData: User = {
          id: user.id,
          username: user.fullName || user.username || email.split('@')[0],
          email: user.email,
          avatar: user.avatar_url || user.avatar,
          region: user.region,
          createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
          hasDoneEntryTest: user.hasDoneEntryTest ?? user.has_done_entry_test ?? false,
        };

        await setUser(userData);
        await storageService.saveUser(userData);
        await initialize();
        
        // New accounts → Entry Test; existing accounts → Home
        if (!userData.hasDoneEntryTest) {
          router.replace('/entry-test' as any);
        } else {
          router.replace('/(tabs)');
        }
      } else {
        if (response.error && (response.error.toLowerCase().includes('xác thực') || response.error.toLowerCase().includes('chưa kích hoạt') || response.error.toLowerCase().includes('verify') || response.error.toLowerCase().includes('active'))) {
          Alert.alert(
            'Chưa xác thực email',
            'Tài khoản của bạn chưa được xác thực. Bạn có muốn nhập mã OTP để xác thực không?',
            [
              { text: 'Hủy' },
              { 
                text: 'Xác thực ngay', 
                onPress: () => router.push({ pathname: '/(auth)/verify-email', params: { email: email.trim() } })
              }
            ]
          );
        } else {
          Alert.alert('Lỗi đăng nhập', response.error || 'Thông tin đăng nhập không chính xác');
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi trong quá trình đăng nhập. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = () => {
    router.push('/(auth)/register');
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
              <DoodleIcon name="person" size={32} color="white" />
            </View>
            <Text style={styles.title}>CHÀO MỪNG!</Text>
            <Text style={styles.subtitle}>ĐĂNG NHẬP ĐỂ VÀO HỆ THỐNG</Text>
          </View>

          <Card variant="doodle" style={styles.card}>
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
              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <DoodleIcon 
                  name={showPassword ? "eye-outline" : "eye-off-outline"} 
                  size={20} 
                  color={COLORS.textSecondary} 
                />
              </Pressable>
            </View>

            <View style={styles.extraRow}>
              <Pressable style={styles.rememberMe} onPress={() => setRememberMe(!rememberMe)}>
                <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                  {rememberMe && <DoodleIcon name="checkmark" size={12} color="white" />}
                </View>
                <Text style={styles.rememberMeText}>GHI NHỚ</Text>
              </Pressable>

              <Pressable style={styles.forgotPassword} onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotPasswordText}>QUÊN MẬT KHẨU?</Text>
              </Pressable>
            </View>

            <Button
              title={loading ? 'ĐANG ĐĂNG NHẬP...' : 'ĐĂNG NHẬP'}
              onPress={handleLogin}
              variant="doodle"
              disabled={loading}
              style={styles.loginButton}
            />

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>HOẶC ĐĂNG NHẬP VỚI</Text>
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

          <Pressable style={styles.registerLink} onPress={handleRegister}>
            <Text style={styles.registerLinkTextSmall}>CHƯA CÓ TÀI KHOẢN?</Text>
            <Text style={styles.registerLinkTextLarge}>ĐĂNG KÝ NGAY</Text>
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
    paddingTop: 40,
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
    marginBottom: 24,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    // Simulate doodle shadow
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 9,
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
    height: 52,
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
  extraRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 5,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  checkboxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rememberMeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  forgotPassword: {
    // Layout handled by extraRow
  },
  forgotPasswordText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#F59E0B', 
    letterSpacing: 1,
  },
  loginButton: {
    width: '100%',
    marginBottom: 20,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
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
    height: 44,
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
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 1,
  },
  registerLink: {
    marginTop: 24,
    alignItems: 'center',
  },
  registerLinkTextSmall: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  registerLinkTextLarge: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});

