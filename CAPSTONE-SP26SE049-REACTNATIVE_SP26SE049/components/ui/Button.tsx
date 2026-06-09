import { View, Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { COLORS } from '@/utils/constants';
import { audioService } from '@/services/audio';
import * as Haptics from 'expo-haptics';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'doodle';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  style,
  textStyle,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      console.log('Haptics failed', e);
    }
    audioService.playClickSound();
    onPress();
  };

  let layoutStyle: ViewStyle = {};
  let innerStyle: ViewStyle = {};
  let innerHeightStyle: ViewStyle = {};

  if (style) {
    const flatStyle = StyleSheet.flatten(style);
    const LAYOUT_KEYS = [
      'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
      'flex', 'flexGrow', 'flexShrink', 'flexBasis',
      'margin', 'marginHorizontal', 'marginVertical', 'marginLeft', 'marginRight', 'marginTop', 'marginBottom',
      'position', 'top', 'left', 'right', 'bottom', 'zIndex',
      'alignSelf', 'aspectRatio'
    ];
    
    Object.keys(flatStyle).forEach((key) => {
      const val = (flatStyle as any)[key];
      if (LAYOUT_KEYS.includes(key)) {
        (layoutStyle as any)[key] = val;
      } else {
        (innerStyle as any)[key] = val;
      }
    });

    if (layoutStyle.height !== undefined || layoutStyle.minHeight !== undefined) {
      innerHeightStyle = { height: '100%' };
    }
  }

  if (variant === 'doodle') {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.doodleShadow,
          layoutStyle,
          pressed && { marginBottom: 0, marginRight: 0, marginTop: 4, marginLeft: 4 }
        ]}
        onPress={handlePress}
        disabled={isDisabled}>
        {({ pressed }) => (
          <View style={[
            styles.doodleContent,
            styles[size],
            innerHeightStyle,
            innerStyle,
            pressed && { top: 0, left: 0 },
            isDisabled && styles.disabled
          ]}>
            {loading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Text
                style={[
                  styles.text,
                  styles.doodleText,
                  styles[`${size}Text`],
                  textStyle,
                ]}>
                {title}
              </Text>
            )}
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      style={[
        styles.button,
        styles[variant],
        styles[size],
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={handlePress}
      disabled={isDisabled}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : COLORS.primary} />
      ) : (
        <Text
          style={[
            styles.text,
            styles[`${variant}Text`],
            styles[`${size}Text`],
            textStyle,
          ]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  // Variants
  primary: {
    backgroundColor: COLORS.primary,
  },
  secondary: {
    backgroundColor: COLORS.secondary,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  doodleShadow: {
    backgroundColor: COLORS.border,
    borderRadius: 16,
    marginBottom: 4,
    marginRight: 4,
  },
  doodleContent: {
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    top: -4,
    left: -4,
  },
  // Sizes
  small: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
  },
  medium: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    minHeight: 48,
  },
  large: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    minHeight: 56,
  },
  // Text styles
  text: {
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  primaryText: {
    color: '#FFFFFF',
  },
  secondaryText: {
    color: '#FFFFFF',
  },
  outlineText: {
    color: COLORS.primary,
  },
  doodleText: {
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
  disabled: {
    opacity: 0.5,
  },
});

