import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { SvgUri } from 'react-native-svg';
import { COLORS } from '@/utils/constants';

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  borderRadius?: number;
}

// Helper to generate a consistent, beautiful background color based on name hash
const getBackgroundColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  // Hand-picked vibrant & pastel colors matching the Neubrutalist aesthetic
  const colors = [
    '#EF4444', // Red
    '#F59E0B', // Amber
    '#10B981', // Emerald
    '#3B82F6', // Blue
    '#6366F1', // Indigo
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#14B8A6', // Teal
    '#F97316', // Orange
    '#84CC16', // Lime
  ];
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

export const Avatar: React.FC<AvatarProps> = ({
  uri,
  name,
  size = 48,
  style,
  textStyle,
  borderRadius,
}) => {
  const [imageError, setImageError] = useState(false);

  // Reset error state when the URI changes
  useEffect(() => {
    setImageError(false);
  }, [uri]);

  const initials = (name || 'P')
    .trim()
    .split(/\s+/)
    .map(part => part.charAt(0))
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const radius = borderRadius ?? (size / 2.5); // Neubrutalist doodle/sketch border radius style
  const bgColor = name ? getBackgroundColor(name) : COLORS.primary;

  // Helper to check if string is an emoji
  const isEmoji = (str: string) => {
    if (!str) return false;
    const regexEmoji = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/;
    return regexEmoji.test(str) && str.length <= 4;
  };

  // Helper to check if it's an SVG
  const isSvg = (url?: string) => {
    if (!url) return false;
    return (
      url.toLowerCase().includes('.svg') ||
      url.toLowerCase().includes('/svg') ||
      url.toLowerCase().includes('dicebear.com')
    );
  };

  // Render initials view as a reusable local component
  const renderInitials = () => (
    <View
      style={[
        styles.avatarBox,
        { width: size, height: size, borderRadius: radius, backgroundColor: bgColor },
        style,
      ]}
    >
      <Text style={[styles.initialsText, { fontSize: size * 0.4 }, textStyle]}>
        {initials}
      </Text>
    </View>
  );

  // If there's an avatar URI / string and it hasn't failed loading yet
  if (uri && uri.trim() !== '' && !imageError) {
    const trimmedUri = uri.trim();

    // 1. Emoji avatar
    if (isEmoji(trimmedUri)) {
      return (
        <View
          style={[
            styles.avatarBox,
            { width: size, height: size, borderRadius: radius, backgroundColor: '#E0F2FE' },
            style,
          ]}
        >
          <Text style={[styles.emojiText, { fontSize: size * 0.55 }, textStyle]}>
            {trimmedUri}
          </Text>
        </View>
      );
    }

    // 2. SVG avatar (e.g. Dicebear)
    if (isSvg(trimmedUri)) {
      return (
        <View
          style={[
            styles.avatarBox,
            { width: size, height: size, borderRadius: radius, overflow: 'hidden' },
            style,
          ]}
        >
          <SvgUri
            uri={trimmedUri}
            width="100%"
            height="100%"
            onError={() => {
              console.warn(`[Avatar] Failed to load SVG: ${trimmedUri}`);
              setImageError(true);
            }}
          />
        </View>
      );
    }

    // 3. Normal raster image URL (JPG, PNG, WebP, etc.)
    return (
      <View
        style={[
          styles.avatarBox,
          { width: size, height: size, borderRadius: radius, overflow: 'hidden' },
          style,
        ]}
      >
        <Image
          source={{ uri: trimmedUri }}
          style={styles.image}
          resizeMode="cover"
          onError={() => {
            console.warn(`[Avatar] Failed to load Image: ${trimmedUri}`);
            setImageError(true);
          }}
        />
      </View>
    );
  }

  // Fallback to initials if no URI is provided or loading failed
  return renderInitials();
};

const styles = StyleSheet.create({
  avatarBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: '#F1F5F9',
  },
  emojiText: {
    textAlign: 'center',
  },
  initialsText: {
    color: 'white',
    fontWeight: '900',
    textAlign: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
