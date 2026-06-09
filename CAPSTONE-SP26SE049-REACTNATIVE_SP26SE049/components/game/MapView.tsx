import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';

import { COLORS } from '@/utils/constants';
import type { GameRegion } from '@/types';

type MapViewProps = {
  regions: GameRegion[];
  selectedRegionId?: GameRegion['id'] | null;
  onSelectRegion?: (regionId: GameRegion['id']) => void;
};

/**
 * Simple stylized Vietnam map with 3 tappable regions (Bắc / Trung / Nam).
 * This is a UI-only component, no real geospatial logic.
 */
export function MapView({ regions, selectedRegionId, onSelectRegion }: MapViewProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bản đồ hành trình Việt Nam</Text>
      <Text style={styles.subtitle}>Chạm vào vùng để khám phá các level luyện phát âm</Text>

      <View style={styles.mapContainer}>
        {regions.map((region) => {
          const isSelected = selectedRegionId === region.id;
          const isLocked = !region.unlocked;

          return (
            <Pressable
              key={region.id}
              style={[
                styles.regionCard,
                styles[`region_${region.id}` as const],
                isSelected && styles.regionSelected,
                isLocked && styles.regionLocked,
              ]}
              disabled={isLocked}
              onPress={() => onSelectRegion?.(region.id)}>
              <View style={styles.regionHeader}>
                <Text style={styles.regionEmoji}>
                  {region.id === 'north' && '🏔️'}
                  {region.id === 'central' && '🌊'}
                  {region.id === 'south' && '🌴'}
                </Text>
                <Text style={styles.regionName}>{region.name}</Text>
              </View>

              <Text style={styles.regionNameEn}>{region.nameEn}</Text>

              <View style={styles.regionFooter}>
                <Text style={styles.levelText}>
                  {region.levels.filter((l) => l.unlocked).length}/{region.levels.length} cấp độ mở khóa
                </Text>
                {isLocked ? (
                  <Text style={styles.lockText}>🔒 Khóa</Text>
                ) : isSelected ? (
                  <Text style={styles.lockText}>Đang chọn</Text>
                ) : (
                  <Text style={styles.lockText}>Chạm để chơi</Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  mapContainer: {
    paddingVertical: 8,
    gap: 12,
  },
  regionCard: {
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  region_north: {
    backgroundColor: COLORS.north + '15',
  },
  region_central: {
    backgroundColor: COLORS.central + '15',
  },
  region_south: {
    backgroundColor: COLORS.south + '15',
  },
  regionSelected: {
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  regionLocked: {
    opacity: 0.4,
  },
  regionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  regionEmoji: {
    fontSize: 24,
  },
  regionName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  regionNameEn: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  regionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelText: {
    fontSize: 13,
    color: COLORS.text,
  },
  lockText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});

