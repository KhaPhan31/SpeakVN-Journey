import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { LogBox } from 'react-native';
import 'react-native-reanimated';

// Suppress harmless WebGL and deprecation warnings from Three.js and Expo GL
LogBox.ignoreLogs([
  'THREE.Clock: This module has been deprecated',
  'EXGL: gl.pixelStorei'
]);

import { useFonts, Nunito_900Black, Nunito_700Bold } from '@expo-google-fonts/nunito';
import * as SplashScreen from 'expo-splash-screen';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useGameStore } from '@/store/useGameStore';
import { Alert, Platform } from 'react-native';
import { useAlertStore } from '@/store/useAlertStore';
import { CustomAlertModal } from '@/components/ui/CustomAlertModal';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Intercept Alert.alert calls to display our custom styled modal
Alert.alert = (title, message, buttons, options) => {
  useAlertStore.getState().alert(
    title || 'Thông báo',
    message || '',
    buttons?.map(btn => ({
      text: btn.text || 'Đồng ý',
      style: btn.style === 'cancel' ? 'cancel' : btn.style === 'destructive' ? 'destructive' : 'default',
      onPress: btn.onPress,
    })),
    {
      subtitle: title ? 'HỆ THỐNG' : 'CẢNH BÁO',
      icon: (title?.toLowerCase().includes('lỗi') || title?.toLowerCase().includes('thất bại') || title?.toLowerCase().includes('error')) ? 'error' : 'warning',
    }
  );
};

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.alert = (message) => {
    useAlertStore.getState().alert('Thông báo', message || '', [{ text: 'Đồng ý' }], { subtitle: 'HỆ THỐNG', icon: 'info' });
  };
}

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const initialize = useGameStore((state) => state.initialize);

  const [loaded, error] = useFonts({
    'Nunito-Black': Nunito_900Black,
    'Nunito-Bold': Nunito_700Bold,
  });

  useEffect(() => {
    // Initialize store when app starts
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="custom-journey" options={{ headerShown: false }} />
        <Stack.Screen name="game/level-select" options={{ headerShown: false }} />
        <Stack.Screen name="game/word-challenge" options={{ headerShown: false }} />
        <Stack.Screen name="game/matching-pairs" options={{ headerShown: false }} />
        <Stack.Screen name="game/word-guess" options={{ headerShown: false }} />
        <Stack.Screen name="game/sentence-completion" options={{ headerShown: false }} />
        <Stack.Screen name="game/conversation" options={{ headerShown: false }} />
        <Stack.Screen name="game/[quizId]" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ headerShown: false }} />
        <Stack.Screen name="feedback" options={{ headerShown: false }} />
        <Stack.Screen name="leaderboard" options={{ headerShown: false }} />
        <Stack.Screen name="friends" options={{ headerShown: false }} />
        <Stack.Screen name="achievements" options={{ headerShown: false }} />
        <Stack.Screen name="entry-test" options={{ headerShown: false }} />
        <Stack.Screen name="daily-challenge" options={{ headerShown: false }} />
        <Stack.Screen name="tournament" options={{ headerShown: false }} />
        <Stack.Screen name="roadmap" options={{ headerShown: false }} />
        <Stack.Screen name="level-detail" options={{ headerShown: false }} />
        <Stack.Screen name="minigames" options={{ headerShown: false }} />
      </Stack>
      <CustomAlertModal />
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
