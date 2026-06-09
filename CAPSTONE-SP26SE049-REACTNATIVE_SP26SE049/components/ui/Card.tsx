import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS } from '@/utils/constants';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined' | 'doodle';
}

export default function Card({ children, style, variant = 'default' }: CardProps) {
  if (variant === 'doodle') {
    return (
      <View style={[styles.doodleShadow, style]}>
        <View style={styles.doodleContent}>
          {children}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles[variant], style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
  },
  default: {
    backgroundColor: COLORS.surface,
  },
  elevated: {
    backgroundColor: COLORS.surface,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  outlined: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  doodleShadow: {
    backgroundColor: COLORS.border,
    borderRadius: 24,
    marginBottom: 4,
    marginRight: 4,
  },
  doodleContent: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 20,
    top: -4,
    left: -4,
  },
});

