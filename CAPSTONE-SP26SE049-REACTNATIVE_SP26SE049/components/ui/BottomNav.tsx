import React from 'react';
import { View, StyleSheet, Pressable, Text, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { COLORS } from '@/utils/constants';
import { audioService } from '@/services/audio';

interface BottomNavProps {
  activeTab: 'home' | 'mailbox' | 'journey' | 'leaderboard' | 'custom-journey';
}

export default function BottomNav({ activeTab }: BottomNavProps) {
  const router = useRouter();

  const navItems = [
    { id: 'home', label: 'Trang chủ', iconActive: 'home' as const, iconInactive: 'home-outline' as const, path: '/(tabs)' },
    { id: 'journey', label: 'Hành trình', iconActive: 'map' as const, iconInactive: 'map-outline' as const, path: '/(tabs)/explore' },
    { id: 'custom-journey', label: 'Gợi ý học', iconActive: 'compass' as const, iconInactive: 'compass-outline' as const, path: '/custom-journey' },
    { id: 'mailbox', label: 'Hộp thư', iconActive: 'mail' as const, iconInactive: 'mail-outline' as const, path: '/(tabs)/mailbox' },
    { id: 'leaderboard', label: 'Xếp hạng', iconActive: 'trophy' as const, iconInactive: 'trophy-outline' as const, path: '/leaderboard' },
  ];

  const handlePress = (path: string, id: string) => {
    audioService.playClickSound();
    if (id === activeTab) return;
    
    if (path.startsWith('/(tabs)')) {
      router.replace(path as any);
    } else {
      router.push(path as any);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        {navItems.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <Pressable
              key={item.id}
              onPress={() => handlePress(item.path, item.id)}
              style={({ pressed }) => [
                styles.navBtn,
                isActive && styles.navBtnActive,
                pressed && { opacity: 0.8 }
              ]}
            >
              <DoodleIcon
                name={isActive ? item.iconActive : item.iconInactive}
                size={20}
                color={isActive ? COLORS.primary : COLORS.textSecondary}
              />
              <Text 
                numberOfLines={1} 
                style={[
                  styles.navText,
                  isActive && styles.navTextActive
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    shadowColor: COLORS.border,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  innerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 4,
  },
  navBtnActive: {
    backgroundColor: COLORS.primary + '12',
    borderColor: COLORS.primary + '30',
  },
  navText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  navTextActive: {
    color: COLORS.primary,
    fontWeight: '900',
  },
});
