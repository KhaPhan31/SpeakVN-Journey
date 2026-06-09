import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming, 
  withSequence, 
  withDelay,
  Easing 
} from 'react-native-reanimated';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Circle, Path } from 'react-native-svg';
import { COLORS } from '@/utils/constants';

interface DoodleLoadingProps {
  message?: string;
}

export const DoodleLoading = ({ message = "Đang tải bài học..." }: DoodleLoadingProps) => {
  const rotation = useSharedValue(0);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scribbleOpacity = useSharedValue(0);
  const scribblePathLength = useSharedValue(0);
  const dot1Scale = useSharedValue(1);
  const dot2Scale = useSharedValue(1);
  const dot3Scale = useSharedValue(1);

  useEffect(() => {
    // Continuous rotation
    rotation.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1,
      false
    );

    // Jitter movement
    translateX.value = withRepeat(
      withSequence(
        withTiming(8, { duration: 500 }),
        withTiming(-4, { duration: 500 }),
        withTiming(4, { duration: 500 }),
        withTiming(0, { duration: 500 })
      ),
      -1,
      false
    );

    translateY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 400 }),
        withTiming(8, { duration: 400 }),
        withTiming(-2, { duration: 400 }),
        withTiming(0, { duration: 400 })
      ),
      -1,
      false
    );

    // Scribble animation
    scribbleOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000 }),
        withTiming(0, { duration: 1000 })
      ),
      -1,
      false
    );

    // Bouncing dots
    const dotConfig = { duration: 600 };
    dot1Scale.value = withRepeat(
      withSequence(withTiming(1.5, dotConfig), withTiming(1, dotConfig)),
      -1,
      true
    );
    dot2Scale.value = withDelay(200, withRepeat(
      withSequence(withTiming(1.5, dotConfig), withTiming(1, dotConfig)),
      -1,
      true
    ));
    dot3Scale.value = withDelay(400, withRepeat(
      withSequence(withTiming(1.5, dotConfig), withTiming(1, dotConfig)),
      -1,
      true
    ));
  }, []);

  const animatedPenStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { translateX: translateX.value },
      { translateY: translateY.value }
    ],
  }));

  const scribbleStyle = useAnimatedStyle(() => ({
    opacity: scribbleOpacity.value,
  }));

  const dot1Style = useAnimatedStyle(() => ({ transform: [{ scale: dot1Scale.value }], opacity: dot1Scale.value }));
  const dot2Style = useAnimatedStyle(() => ({ transform: [{ scale: dot2Scale.value }], opacity: dot2Scale.value }));
  const dot3Style = useAnimatedStyle(() => ({ transform: [{ scale: dot3Scale.value }], opacity: dot3Scale.value }));

  return (
    <View style={styles.container}>
      <View style={styles.animationContainer}>
        {/* Playful Scribble (Slightly offset) */}
        <Animated.View style={[styles.scribbleContainer, scribbleStyle]}>
          <Svg width="80" height="80" viewBox="0 0 100 100">
            <Path
              d="M10,90 Q50,10 90,90 T170,90"
              fill="none"
              stroke={COLORS.primary}
              strokeWidth="3"
              strokeLinecap="round"
              opacity={0.3}
            />
          </Svg>
        </Animated.View>

        {/* Sketchy Circle background */}
        <View style={styles.svgContainer}>
          <Svg width="100" height="100" viewBox="0 0 100 100">
            <Circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={COLORS.primary}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="20 10 5 15"
              opacity={0.15}
            />
          </Svg>
        </View>

        {/* Spinning & Jittering Pen Nib */}
        <Animated.View style={[styles.penWrapper, animatedPenStyle]}>
          <View style={styles.pulseEffect} />
          <DoodleIcon name="pen-nib" size={36} color={COLORS.primary} />
        </Animated.View>
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.messageText}>{message}</Text>
        <View style={styles.dotsRow}>
          <Animated.View style={[styles.dot, dot1Style]} />
          <Animated.View style={[styles.dot, dot2Style]} />
          <Animated.View style={[styles.dot, dot3Style]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: 300,
  },
  animationContainer: {
    width: 120,
    height: 120,
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgContainer: {
    position: 'absolute',
  },
  scribbleContainer: {
    position: 'absolute',
    top: -30,
    left: -30,
  },
  penWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseEffect: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.primary,
    opacity: 0.1,
  },
  textContainer: {
    alignItems: 'center',
    gap: 8,
  },
  messageText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
});
