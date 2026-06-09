import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { Region } from '@/types';
import { REGIONS, COLORS } from '@/utils/constants';

const AVATARS = ['👤', '👨', '👩', '🧑', '👦', '👧'];

export default function CharacterCreationScreen() {
  const router = useRouter();
  const { user, setUser } = useGameStore();
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);

  const handleComplete = async () => {
    if (!selectedRegion) {
      return;
    }

    if (user) {
      await setUser({
        ...user,
        avatar: selectedAvatar,
        region: selectedRegion,
      });
    }

    router.replace('/entry-test');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Tạo nhân vật</Text>
      <Text style={styles.subtitle}>Chọn avatar và vùng miền của bạn</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Chọn Avatar</Text>
        <View style={styles.avatarGrid}>
          {AVATARS.map((avatar) => (
            <Pressable
              key={avatar}
              style={[
                styles.avatarButton,
                selectedAvatar === avatar && styles.avatarButtonSelected,
              ]}
              onPress={() => setSelectedAvatar(avatar)}>
              <Text style={styles.avatarEmoji}>{avatar}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vùng miền của bạn</Text>
        {Object.values(REGIONS).map((region) => (
          <Pressable
            key={region.id}
            style={[
              styles.regionButton,
              selectedRegion === region.id && styles.regionButtonSelected,
            ]}
            onPress={() => setSelectedRegion(region.id)}>
            <Text style={styles.regionEmoji}>{region.icon}</Text>
            <View style={styles.regionInfo}>
              <Text style={styles.regionName}>{region.name}</Text>
              <Text style={styles.regionNameEn}>{region.nameEn}</Text>
            </View>
            {selectedRegion === region.id && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[
          styles.button,
          !selectedRegion && styles.buttonDisabled,
        ]}
        onPress={handleComplete}
        disabled={!selectedRegion}>
        <Text style={styles.buttonText}>Hoàn thành</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 40,
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  avatarButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
  },
  avatarEmoji: {
    fontSize: 32,
  },
  regionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  regionButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
  },
  regionEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  regionInfo: {
    flex: 1,
  },
  regionName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  regionNameEn: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  checkmark: {
    fontSize: 24,
    color: COLORS.primary,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});

