import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MOCK_LEVELS } from '@/utils/mockData';
import { COLORS } from '@/utils/constants';
import type { Region } from '@/types';
import Button from '@/components/ui/Button';

export default function LevelSelectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ regionId?: string }>();
  const regionId = (params.regionId as Region) ?? 'north';

  const levels = MOCK_LEVELS.filter((level) => level.region === regionId);

  const handleStartLevel = (levelId: string) => {
    // Tạm thời chỉ mock, chưa vào gameplay thật
    Alert.alert('Bắt đầu cấp độ', `Cấp độ ID: ${levelId} (UI giới thiệu)`);
  };

  return (
    <ThemedView style={styles.screen}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          Chọn cấp độ
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Vùng: {regionId === 'north' ? 'Miền Bắc' : regionId === 'central' ? 'Miền Trung' : 'Miền Nam'}
        </ThemedText>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {levels.map((level) => (
          <View
            key={level.id}
            style={[
              styles.card,
              !level.unlocked && styles.cardLocked,
              level.unlocked && styles.cardUnlocked,
            ]}>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.cardTitle}>
                Cấp độ {level.number}: {level.name}
              </ThemedText>
              <ThemedText style={styles.cardMeta}>
                Cặp âm: {level.pronunciationPair.toUpperCase()} • Độ khó:{' '}
                {level.difficulty === 'easy'
                  ? 'Dễ'
                  : level.difficulty === 'medium'
                  ? 'Trung bình'
                  : 'Khó'}
              </ThemedText>
              <ThemedText style={styles.cardMeta}>
                {level.words.length} từ • Sao:{' '}
                {level.stars > 0 ? '⭐'.repeat(level.stars) : 'Chưa có'}
              </ThemedText>
            </View>
            <Button
              variant={level.unlocked ? 'primary' : 'secondary'}
              size="small"
              disabled={!level.unlocked}
              title={level.unlocked ? 'Bắt đầu' : 'Khóa'}
              onPress={() => handleStartLevel(level.id)}
            />
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          variant="secondary"
          size="medium"
          title="Quay lại bản đồ"
          onPress={() => router.back()}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  header: {
    gap: 4,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  list: {
    gap: 12,
    paddingVertical: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 12,
  },
  cardLocked: {
    opacity: 0.5,
  },
  cardUnlocked: {
    borderColor: COLORS.primary,
  },
  cardTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  footer: {
    marginTop: 4,
  },
});


